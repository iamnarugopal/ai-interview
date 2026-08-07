import { generateSafeUniqueID, generateSlug } from "../utils/job.utils.js";
export default function invitationService(app) {
  const service = {
    createInvitation: async (
      companyId,
      { job_id, first_name, last_name, email, phone_code, phone_number },
    ) => {
      return app.withTransaction(async (conn) => {
        // Verify job
        const [jobs] = await conn.query(
          `
      SELECT id
      FROM jobs
      WHERE id = ?
        AND company_id = ?
        AND is_active = 1
        AND deleted_at IS NULL
      LIMIT 1
      `,
          [job_id, companyId],
        );

        if (!jobs.length) {
          throw Object.assign(new Error("Job not found."), {
            statusCode: 404,
          });
        }

        // Expire old invitations
        await conn.query(
          `
      UPDATE invitations
      SET status = 6
      WHERE job_id = ?
        AND status = 1
        AND expiry_date <= NOW()
      `,
          [job_id],
        );

        // Check active invitation
        const [existing] = await conn.query(
          `
      SELECT id
      FROM invitations
      WHERE job_id = ?
        AND LOWER(email) = LOWER(?)
        AND status IN (1,2,3,4)
      LIMIT 1
      `,
          [job_id, email],
        );

        if (existing.length) {
          throw Object.assign(
            new Error(
              "An active invitation already exists for this candidate.",
            ),
            {
              statusCode: 400,
            },
          );
        }

        const invitationUniqueId = await generateSafeUniqueID(
          conn,
          "invitations",
          "unique_id",
        );

        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + 7);

        await conn.query(
          `
      INSERT INTO invitations (
        unique_id,
        job_id,
        company_id,
        first_name,
        last_name,
        email,
        phone_code,
        phone_number,
        status,
        expiry_date
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
          [
            invitationUniqueId,
            job_id,
            companyId,
            first_name,
            last_name,
            email,
            phone_code,
            phone_number,
            1,
            expiryDate,
          ],
        );

        return { unique_id: invitationUniqueId };
      });
    },
    lookupCandidateByEmail: async (email) => {
      const normalizedEmail = email?.trim()?.toLowerCase();
      if (!normalizedEmail) {
        throw Object.assign(new Error("Email is required"), {
          statusCode: 400,
        });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) {
        throw Object.assign(new Error("Enter a valid email address"), {
          statusCode: 400,
        });
      }

      const [[candidate]] = await app.mysql.query(
        `SELECT
          u.id,
          u.first_name,
          u.last_name,
          u.email,
          u.phone_number,
          u.country_id,
          c.name AS country_name,
          c.dial AS country_dial
        FROM candidates u
        LEFT JOIN countries c ON u.country_id = c.id
        WHERE LOWER(u.email) = ?
        LIMIT 1`,
        [normalizedEmail],
      );

      if (!candidate) {
        return {
          exists: false,
          candidate: null,
        };
      }

      return {
        exists: true,
        candidate: {
          id: candidate.id,
          first_name: candidate.first_name,
          last_name: candidate.last_name,
          email: candidate.email,
          phone_number: candidate.phone_number,
          phone_code: candidate.country_id,
          country: candidate.country_id
            ? {
                id: candidate.country_id,
                name: candidate.country_name,
                dial: candidate.country_dial,
              }
            : null,
        },
      };
    },
    syncInvitationsFromCandidate: async ({
      email,
      first_name,
      last_name,
      phone_code,
      phone_number,
    }) => {
      const normalizedEmail = email?.trim()?.toLowerCase();
      if (!normalizedEmail) return { updated: 0 };

      const [result] = await app.mysql.query(
        `UPDATE invitations
         SET
           first_name = COALESCE(?, first_name),
           last_name = COALESCE(?, last_name),
           phone_code = COALESCE(?, phone_code),
           phone_number = COALESCE(?, phone_number)
         WHERE LOWER(email) = ?
           AND status IN (1, 2, 3, 4)`,
        [
          first_name || null,
          last_name || null,
          phone_code || null,
          phone_number || null,
          normalizedEmail,
        ],
      );

      return { updated: result?.affectedRows || 0 };
    },
    getInvitations: async (companyId, jobId, status) => {
      const statuses = status.split(",").map(Number).filter(Boolean);
      const placeholders = statuses.map(() => "?").join(",");
      const [rows] = await app.mysql.query(
        `SELECT 
      i.*,
      c.name AS country_name,
      c.dial AS country_dial
   FROM invitations i
   JOIN jobs j ON i.job_id = j.id
   LEFT JOIN countries c ON i.phone_code = c.id
   WHERE i.company_id = ? 
     AND j.unique_id = ? 
     AND i.status IN (${placeholders})
   ORDER BY i.updated_at DESC`,
        [companyId, jobId, ...statuses],
      );

      const [[counts]] = await app.mysql.query(
        `SELECT
    SUM(CASE WHEN i.status IN (1,2) THEN 1 ELSE 0 END) AS invitedCount,
    SUM(CASE WHEN i.status = 3 THEN 1 ELSE 0 END) AS readyForReviewCount,
    SUM(CASE WHEN i.status = 4 THEN 1 ELSE 0 END) AS shortlistedCount,
    SUM(CASE WHEN i.status IN (5,6,7) THEN 1 ELSE 0 END) AS closedCount
FROM invitations i
JOIN jobs j ON i.job_id = j.id
WHERE i.company_id = ?
  AND j.unique_id = ?`,
        [companyId, jobId],
      );

      const body = {
        invitations: rows,
        invitedCount: counts?.invitedCount || 0,
        readyForReviewCount: counts?.readyForReviewCount || 0,
        shortlistedCount: counts?.shortlistedCount || 0,
        closedCount: counts?.closedCount || 0,
      };

      return body;
    },
    getCompanyCandidates: async (companyId, status) => {
      const statuses = status
        ? status.split(",").map(Number).filter(Boolean)
        : [1, 2, 3, 4, 5, 6, 7];

      if (!statuses.length) {
        throw Object.assign(new Error("Valid status is required"), {
          statusCode: 400,
        });
      }

      const placeholders = statuses.map(() => "?").join(",");
      const [rows] = await app.mysql.query(
        `SELECT
      i.*,
      c.name AS country_name,
      c.dial AS country_dial,
      j.title AS job_title,
      j.unique_id AS job_unique_id
   FROM invitations i
   JOIN jobs j ON i.job_id = j.id
   LEFT JOIN countries c ON i.phone_code = c.id
   WHERE i.company_id = ?
     AND j.deleted_at IS NULL
     AND i.status IN (${placeholders})
   ORDER BY i.updated_at DESC`,
        [companyId, ...statuses],
      );

      const [[counts]] = await app.mysql.query(
        `SELECT
    COUNT(*) AS allCount,
    SUM(CASE WHEN i.status IN (1,2) THEN 1 ELSE 0 END) AS invitedCount,
    SUM(CASE WHEN i.status = 3 THEN 1 ELSE 0 END) AS readyForReviewCount,
    SUM(CASE WHEN i.status = 4 THEN 1 ELSE 0 END) AS shortlistedCount,
    SUM(CASE WHEN i.status IN (5,6,7) THEN 1 ELSE 0 END) AS closedCount
FROM invitations i
JOIN jobs j ON i.job_id = j.id
WHERE i.company_id = ?
  AND j.deleted_at IS NULL`,
        [companyId],
      );

      return {
        invitations: rows,
        allCount: counts?.allCount || 0,
        invitedCount: counts?.invitedCount || 0,
        readyForReviewCount: counts?.readyForReviewCount || 0,
        shortlistedCount: counts?.shortlistedCount || 0,
        closedCount: counts?.closedCount || 0,
      };
    },
    deleteInvitation: async (companyId, id) => {
      const [existing] = await app.mysql.query(
        `SELECT id FROM invitations WHERE id = ? AND company_id = ?`,
        [id, companyId],
      );

      if (existing.length === 0) {
        const error = new Error("Invitation not found");
        error.statusCode = 404;
        throw error;
      }

      await app.mysql.query(
        `DELETE FROM invitations WHERE id = ? AND company_id = ?`,
        [id, companyId],
      );

      return true;
    },
    updateInvitationStatus: async (companyId, { id, status }) => {
      if (!id && !status) {
        const error = new Error("Invitation Id and status is required");
        error.statusCode = 400;
        throw error;
      }

      const [result] = await app.mysql.query(
        `SELECT id FROM invitations WHERE id = ? AND company_id = ?`,
        [id, companyId],
      );

      if (!result[0]) {
        const error = new Error("Invitation not found");
        error.statusCode = 400;
        throw error;
      }

      await app.mysql.query(
        `UPDATE invitations
     SET status = ?
     WHERE id = ? AND company_id = ?`,
        [status, id, companyId],
      );
      return true;
    },
    saveReview: async (companyId, { invite_id, rating, review }) => {
      try {
        if (!invite_id || !rating || !review) {
          throw Object.assign(
            new Error("Invitation Id, rating and review are required"),
            { statusCode: 400 },
          );
        }

        if (isNaN(rating) || rating < 1 || rating > 5) {
          throw Object.assign(new Error("Rating should be between 1 - 5"), {
            statusCode: 400,
          });
        }

        const [invitationExisting] = await app.mysql.query(
          `SELECT id 
       FROM invitations 
       WHERE id = ? AND company_id = ? 
       LIMIT 1`,
          [invite_id, companyId],
        );

        if (invitationExisting.length === 0) {
          throw Object.assign(new Error("Invitation not found"), {
            statusCode: 404,
          });
        }

        // Check if review already exists
        const [existingReview] = await app.mysql.query(
          `SELECT id FROM invitation_reviews WHERE invite_id = ? LIMIT 1`,
          [invite_id],
        );

        if (existingReview.length > 0) {
          // Update existing review
          await app.mysql.query(
            `UPDATE invitation_reviews 
            SET rating = ?, review = ? 
            WHERE invite_id = ?`,
            [rating, review, invite_id],
          );
          const updatedReview = await service.getReviewById({
            invite_id: invite_id,
          });
          return {
            message: "Review updated successfully",
            data: updatedReview,
          };
        } else {
          // Insert new review
          const [row] = await app.mysql.query(
            `INSERT INTO invitation_reviews 
            (invite_id, rating, review) 
            VALUES (?, ?, ?)`,
            [invite_id, rating, review],
          );
          const newReview = await service.getReviewById({ id: row.insertId });
          return {
            message: "Review created successfully",
            data: newReview,
          };
        }
      } catch (err) {
        throw err;
      }
    },
    getReviewById: async ({ id, invite_id }) => {
      if (!id && !invite_id) {
        throw Object.assign(new Error("Id or invite_id is required"), {
          statusCode: 400,
        });
      }

      let query = `
        SELECT * FROM invitation_reviews 
        WHERE
      `;
      const params = [];

      if (id) {
        query += ` id = ?`;
        params.push(id);
      } else if (invite_id) {
        query += ` invite_id = ?`;
        params.push(invite_id);
      }

      const [rows] = await app.mysql.query(query, params);

      const review = rows[0];
      return review;
    },
    getAttemptDetail: async (
      companyId,
      { job_unique_id, invite_unique_id },
    ) => {
      if (!job_unique_id || !invite_unique_id) {
        throw Object.assign(
          new Error("job_unique_id and invite_unique_id is required"),
          { statusCode: 400 },
        );
      }

      const [[inviteDetail]] = await app.mysql.query(
        `
SELECT
  i.*,
  c.name AS country_name,
  c.dial AS country_dial,
  j.title AS job_title,
  j.unique_id AS job_unique_id
FROM invitations i
INNER JOIN jobs j
  ON j.id = i.job_id
LEFT JOIN countries c
  ON c.id = i.phone_code
WHERE i.company_id = ?
  AND i.unique_id = ?
  AND j.unique_id = ?
LIMIT 1
`,
        [companyId, invite_unique_id, job_unique_id],
      );

      if (!inviteDetail) {
        throw Object.assign(new Error("Invitation not found"), {
          statusCode: 404,
        });
      }

      const [reviewRows] = await app.mysql.query(
        "SELECT * FROM invitation_reviews WHERE invite_id = ? LIMIT 1",
        [inviteDetail.id],
      );
      const reviewDetail = reviewRows[0] || null;

      const [[session]] = await app.mysql.query(
        `
SELECT
  id,
  unique_id,
  status,
  duration_seconds,
  minimum_questions,
  total_questions,
  total_answered,
  started_at,
  ends_at,
  completed_at,
  created_at,
  updated_at
FROM interview_sessions
WHERE invitation_id = ?
ORDER BY id DESC
LIMIT 1
`,
        [inviteDetail.id],
      );

      let qa = [];
      let media = {
        camera: null,
        screen: null,
      };
      let result = null;

      if (session?.id) {
        const [qaRows] = await app.mysql.query(
          `
SELECT
  iq.id AS question_id,
  iq.unique_id AS question_unique_id,
  iq.sequence_no,
  iq.question_type,
  iq.question_text,
  iq.difficulty,
  ia.id AS answer_id,
  ia.unique_id AS answer_unique_id,
  ia.transcript AS answer_transcript,
  ia.score AS answer_score,
  ia.quality AS answer_quality,
  ia.ai_feedback,
  ia.answer_duration_seconds
FROM interview_questions iq
LEFT JOIN interview_answers ia
  ON ia.question_id = iq.id
 AND ia.session_id = iq.session_id
WHERE iq.session_id = ?
  AND (iq.question_type IS NULL OR iq.question_type <> 'outro')
ORDER BY iq.sequence_no ASC
`,
          [session.id],
        );

        qa = qaRows;

        const [mediaRows] = await app.mysql.query(
          `
SELECT
  media_type,
  merge_status,
  cloudinary_public_id,
  cloudinary_video_url,
  cloudinary_optimized_video_url,
  cloudinary_stream_url,
  cloudinary_thumbnail_url,
  duration_seconds,
  error_message,
  updated_at
FROM interview_session_media
WHERE session_id = ?
`,
          [session.id],
        );

        for (const row of mediaRows) {
          const payload = {
            media_type: row.media_type,
            merge_status: row.merge_status,
            video_url:
              row.cloudinary_optimized_video_url ||
              row.cloudinary_video_url ||
              null,
            stream_url: row.cloudinary_stream_url || null,
            thumbnail_url: row.cloudinary_thumbnail_url || null,
            duration_seconds: row.duration_seconds,
            error_message: row.error_message,
            updated_at: row.updated_at,
          };

          if (row.media_type === "camera") {
            media.camera = payload;
          } else if (row.media_type === "screen") {
            media.screen = payload;
          }
        }

        const [[resultRow]] = await app.mysql.query(
          `
SELECT
  id,
  session_id,
  overall_score,
  technical_score,
  communication_score,
  relevance_score,
  strengths,
  weaknesses,
  summary,
  recommendation,
  generated_at,
  created_at,
  updated_at
FROM interview_results
WHERE session_id = ?
ORDER BY id DESC
LIMIT 1
`,
          [session.id],
        );

        result = resultRow || null;
      }

      return {
        inviteDetail,
        reviewDetail,
        session: session || null,
        qa,
        media,
        result,
      };
    },
  };
  return service;
}
