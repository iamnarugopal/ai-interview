import { generateSafeUniqueID, generateSlug } from "../utils/job.utils.js";
import { formatVideo } from "../utils/video.utils.js";

export default function invitationService(app) {
  const service = {
    createInvitation: async (
      companyId,
      { job_id, first_name, last_name, email, phone_code, phone_number },
    ) => {
      return app.withTransaction(async (conn) => {
        const [jobs] = await conn.query(
          `SELECT id, question_retakes 
       FROM jobs 
       WHERE id = ? AND company_id = ? AND is_active = 1`,
          [job_id, companyId],
        );

        if (jobs.length === 0) {
          throw Object.assign(new Error("Job not found or inactive"), {
            statusCode: 404,
          });
        }

        const [invitationExisting] = await conn.query(
          `SELECT id FROM invitations WHERE job_id = ? AND email = ? AND expiry_date > NOW()`,
          [job_id, email],
        );

        if (invitationExisting.length > 0) {
          throw Object.assign(
            new Error("Invitation already sent to this candidate"),
            { statusCode: 400 },
          );
        }

        const [questions] = await conn.query(
          `SELECT id 
   FROM job_questions 
   WHERE job_id = ?`,
          [job_id],
        );

        if (questions.length === 0) {
          throw Object.assign(
            new Error("Add at least one question before sending an invitation"),
            { statusCode: 400 },
          );
        }

        const invitationUniqueID = await generateSafeUniqueID(
          app.mysql,
          "invitations",
          "uniqueId",
        );
        const expiryDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
        const [inviteRes] = await conn.query(
          `INSERT INTO invitations
       (uniqueId, job_id, company_id, first_name, last_name, email, phone_code, phone_number, status, expiry_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            invitationUniqueID,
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
        const job = jobs[0];
        const values = questions.map((q) => [
          inviteRes.insertId, // invite_id
          q.id, // question_id
          job.question_retakes,
        ]);
        await conn.query(
          `INSERT INTO invite_retakes (invite_id, question_id, retakes)
   VALUES ?`,
          [values],
        );
        return true;
      });
    },
    getInvitations: async (companyId, jobId, status) => {
      const [rows] = await app.mysql.query(
        `SELECT 
      i.*,
      c.name AS country_name,
      c.dial AS country_dial
   FROM invitations i
   JOIN jobs j ON i.job_id = j.id
   LEFT JOIN countries c ON i.phone_code = c.id
   WHERE i.company_id = ? 
     AND j.uniqueId = ? 
     AND i.status = ?
   ORDER BY i.updated_at DESC`,
        [companyId, jobId, status],
      );

      const [[counts]] = await app.mysql.query(
        `SELECT 
       SUM(CASE WHEN i.status = 1 THEN 1 ELSE 0 END) AS invitedCount,
       SUM(CASE WHEN i.status = 2 THEN 1 ELSE 0 END) AS toEvaluateCount,
       SUM(CASE WHEN i.status = 3 THEN 1 ELSE 0 END) AS shortlistedCount,
       SUM(CASE WHEN i.status = 4 THEN 1 ELSE 0 END) AS discardedCount
     FROM invitations i
     JOIN jobs j ON i.job_id = j.id
     WHERE i.company_id = ? 
       AND j.uniqueId = ?`,
        [companyId, jobId],
      );

      const body = {
        invitations: rows,
        invitedCount: counts?.invitedCount || 0,
        toEvaluateCount: counts?.toEvaluateCount || 0,
        shortlistedCount: counts?.shortlistedCount || 0,
        discardedCount: counts?.discardedCount || 0,
      };

      return body;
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

      // 1. Fetch invite
      const [[inviteDetail]] = await app.mysql.query(
        "SELECT * FROM invitations WHERE company_id = ? AND uniqueId = ?",
        [companyId, invite_unique_id],
      );

      if (!inviteDetail) {
        throw Object.assign(new Error("Invitation not found"), {
          statusCode: 404,
        });
      }

      // 2. Fetch all attempts in one query
      const [invitationAttemptRows] = await app.mysql.query(
        "SELECT * FROM invitation_attempts WHERE invite_id = ?",
        [inviteDetail.id],
      );

      if (!invitationAttemptRows?.length) {
        return { inviteDetail, attemptDetail: [] };
      }

      // 3. Collect all video IDs upfront
      const questionVideoIds = [
        ...new Set(
          invitationAttemptRows.map((a) => a.question_video_id).filter(Boolean),
        ),
      ];
      const answerVideoIds = [
        ...new Set(
          invitationAttemptRows.map((a) => a.answer_video_id).filter(Boolean),
        ),
      ];

      // 4. Batch fetch both video sets in parallel — 2 queries total, not 2×N
      const [questionVideosRows, answerVideosRows] = await Promise.all([
        questionVideoIds.length
          ? app.mysql.query("SELECT * FROM videos WHERE id IN (?)", [
              questionVideoIds,
            ])
          : [[]],
        answerVideoIds.length
          ? app.mysql.query("SELECT * FROM answer_videos WHERE id IN (?)", [
              answerVideoIds,
            ])
          : [[]],
      ]);

      // 5. Index by id for O(1) lookup
      const questionVideoMap = Object.fromEntries(
        questionVideosRows[0].map((v) => [v.id, v]),
      );
      const answerVideoMap = Object.fromEntries(
        answerVideosRows[0].map((v) => [v.id, v]),
      );

      // 6. Assemble result — pure mapping, no async
      const attemptDetail = invitationAttemptRows.map((attempt) => ({
        attempt,
        questionVideo: questionVideoMap[attempt.question_video_id] ?? null,
        answerVideo: answerVideoMap[attempt.answer_video_id] ?? null,
      }));

      // 7. Fetch review data from invitation_reviews
      const [reviewRows] = await app.mysql.query(
        "SELECT * FROM invitation_reviews WHERE invite_id = ?",
        [inviteDetail.id],
      );

      const reviewDetail = reviewRows[0] || null;

      return { inviteDetail, attemptDetail, reviewDetail };
    },
  };
  return service;
}
