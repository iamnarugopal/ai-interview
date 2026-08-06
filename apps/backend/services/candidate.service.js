import { generateSafeUniqueID } from "../utils/job.utils.js";
import { validateFile } from "../utils/upload.utils.js";
import { formatVideo } from "../utils/video.utils.js";
import crypto from "crypto";

export default function candidateService(app) {
  const getUserByField = async (field, value) => {
    const [rows] = await app.mysql.query(
      `SELECT 
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        u.email_verified,
        u.phone_number,
        u.password,
        u.profile_picture,
        u.country_id,
        c.name AS country_name,
        c.dial AS country_dial
      FROM candidates u
      LEFT JOIN countries c ON u.country_id = c.id
      WHERE ${field} = ?`,
      [value],
    );
    return rows[0] || null;
  };
  const formatUser = (user) => ({
    id: user.id,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    phone_number: user.phone_number,
    profile_picture: user.profile_picture,
    country: {
      id: user.country_id,
      name: user.country_name,
      dial: user.country_dial,
    },
  });
  const service = {
    signup: async ({
      first_name,
      last_name,
      email,
      password,
      country_id,
      phone_number,
    }) => {
      // 🔍 Check existing user

      const [existing] = await app.mysql.query(
        `SELECT id FROM candidates WHERE email = ?
  UNION
  SELECT id FROM companies WHERE email = ?
  `,
        [email, email],
      );

      if (existing.length > 0) {
        const error = new Error("Email is already registered");
        error.statusCode = 400;
        throw error;
      }
      // 🔐 Hash password
      const hashedPassword = await app.bcrypt.hash(password, 10);

      // 💾 Insert user
      const [result] = await app.mysql.query(
        `INSERT INTO candidates 
    (first_name, last_name, email, password, country_id, phone_number) 
    VALUES (?, ?, ?, ?, ?, ?)`,
        [
          first_name,
          last_name,
          email,
          hashedPassword,
          country_id || null,
          phone_number || null,
        ],
      );

      return await service.resendVerificationToken(email);
    },
    login: async (email, password) => {
      const user = await getUserByField("u.email", email);
      if (!user) return null;

      if (!user.email_verified) {
        const error = new Error("Email not verified");
        error.statusCode = 403;
        throw error;
      }
      const isMatch = await app.bcrypt.compare(password, user.password);
      if (!isMatch) return null;
      return formatUser(user);
    },
    getUserById: async (id) => {
      const user = await getUserByField("u.id", id);
      if (!user) return null;
      return formatUser(user);
    },
    resendVerificationToken: async (email) => {
      // Check if user exists
      const [rows] = await app.mysql.query(
        `SELECT id, email, first_name, email_verified FROM candidates WHERE email = ?`,
        [email],
      );

      const user = rows[0];

      if (!user) {
        const error = new Error("Email not found");
        error.statusCode = 404;
        throw error;
      }

      if (user.email_verified) {
        const error = new Error("Email already verified");
        error.statusCode = 400;
        throw error;
      }

      // Generate token
      const token = crypto.randomBytes(32).toString("hex");
      const expires = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour

      // Store token in db
      await app.mysql.query(
        `UPDATE candidates 
         SET email_verification_token = ?, email_verification_expires = ? 
         WHERE email = ?`,
        [token, expires, email],
      );

      return { token, email: user.email, first_name: user.first_name };
    },
    verifyEmail: async (token) => {
      const [rows] = await app.mysql.query(
        `SELECT id, email_verification_expires 
         FROM candidates 
         WHERE email_verification_token = ?`,
        [token],
      );

      const user = rows[0];

      if (!user) {
        const error = new Error("Invalid token");
        error.statusCode = 400;
        throw error;
      }

      if (new Date() > new Date(user.email_verification_expires)) {
        const error = new Error("Token expired");
        error.statusCode = 400;
        throw error;
      }

      // Mark email as verified and clear token
      await app.mysql.query(
        `UPDATE candidates 
         SET email_verified = NOW(), 
             email_verification_token = NULL, 
             email_verification_expires = NULL 
         WHERE email_verification_token = ?`,
        [token],
      );

      return true;
    },
    forgotPassword: async (email) => {
      const [rows] = await app.mysql.query(
        `SELECT id, email, first_name FROM candidates WHERE email = ?`,
        [email],
      );

      const user = rows[0];
      if (!user) {
        const error = new Error("Email not found");
        error.statusCode = 404;
        throw error;
      }

      const token = crypto.randomBytes(32).toString("hex");
      const expires = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour

      await app.mysql.query(
        `INSERT INTO candidate_password_reset_tokens 
        (email, candidate_id, password_reset_token, password_reset_expires) 
        VALUES (?, ?, ?, ?)`,
        [email, user?.id, token, expires],
      );
      return { token, first_name: user.first_name };
    },
    resetPassword: async (token, newPassword) => {
      const [rows] = await app.mysql.query(
        `SELECT candidate_id, password_reset_expires 
         FROM candidate_password_reset_tokens 
         WHERE password_reset_token = ?`,
        [token],
      );

      const user = rows[0];
      if (!user) {
        const error = new Error("Invalid token");
        error.statusCode = 400;
        throw error;
      }

      if (new Date() > new Date(user.password_reset_expires)) {
        const error = new Error("Token expired");
        error.statusCode = 400;
        throw error;
      }

      const hashedPassword = await app.bcrypt.hash(newPassword, 10);

      await app.mysql.query(
        `UPDATE candidates 
              SET password = ?
              WHERE id = ?`,
        [hashedPassword, user?.id],
      );

      await app.mysql.query(
        `DELETE FROM candidate_password_reset_tokens 
            WHERE password_reset_token = ?`,
        [token],
      );

      return true;
    },
    changePassword: async (userId, oldPassword, newPassword) => {
      // Get current password
      const [rows] = await app.mysql.query(
        `SELECT password FROM candidates WHERE id = ?`,
        [userId],
      );

      const user = rows[0];
      if (!user) {
        const error = new Error("User not found");
        error.statusCode = 404;
        throw error;
      }

      // Check old password
      const isMatch = await app.bcrypt.compare(oldPassword, user.password);
      if (!isMatch) {
        const error = new Error("Current password is incorrect");
        error.statusCode = 400;
        throw error;
      }

      // Hash new password
      const hashedPassword = await app.bcrypt.hash(newPassword, 10);

      await app.mysql.query(`UPDATE candidates SET password = ? WHERE id = ?`, [
        hashedPassword,
        userId,
      ]);

      return true;
    },
    verifyRecaptcha: async (recaptcha_token) => {
      try {
        if (!recaptcha_token) {
          throw new Error("reCaptcha Token missing");
        }

        const params = new URLSearchParams({
          secret: app.config.RECAPTCHA_SECRET_KEY,
          response: recaptcha_token,
        });

        const res = await fetch(
          "https://www.google.com/recaptcha/api/siteverify",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: params,
          },
        );
        const data = await res.json();
        if (data.success && data.score > 0.5) {
          return {
            success: true,
            score: data.score,
          };
        }
        throw new Error("reCaptcha verification failed");
      } catch (err) {
        throw new Error(err.message || "reCaptcha service error");
      }
    },
    updateProfile: async (userId, data) => {
      const allowedFields = [
        "first_name",
        "last_name",
        "phone_number",
        "country_id",
        "profile_picture",
      ];
      const fields = [];
      const values = [];

      for (const field of allowedFields) {
        if (data[field] !== undefined) {
          fields.push(`${field} = ?`);
          values.push(data[field]);
        }
      }
      if (fields.length === 0) {
        const error = new Error("No fields to update");
        error.statusCode = 400;
        throw error;
      }
      values.push(userId);

      await app.mysql.query(
        `UPDATE candidates SET ${fields.join(", ")} WHERE id = ?`,
        values,
      );

      const user = await getUserByField("u.id", userId);
      return formatUser(user);
    },
    getDashboardData: async (candidate) => {
      try {
        const [invitations] = await app.mysql.query(
          `
      SELECT
        i.*,

        s.id AS session_id,
        s.unique_id AS session_unique_id,
        s.status AS session_status,
        s.started_at AS session_started_at,
        s.ends_at AS session_ends_at

      FROM invitations i

      LEFT JOIN interview_sessions s
        ON s.invitation_id = i.id
        AND s.id = (
          SELECT s2.id
          FROM interview_sessions s2
          WHERE s2.invitation_id = i.id
          ORDER BY s2.started_at DESC
          LIMIT 1
        )

      WHERE
        LOWER(i.email) = LOWER(?)
        AND (
          (
            i.status = 1
            AND i.expiry_date > NOW()
          )
          OR
          (
             i.status = 2
              AND s.status = 'in_progress'
          )
        )

      ORDER BY i.created_at DESC
      `,
          [candidate.email],
        );

        const jobs = [];

        for (const invite of invitations) {
          // Expire interview if needed
          if (
            invite.status === 2 &&
            invite.session_id &&
            invite.session_status === "in_progress"
          ) {
            try {
              await app.candidateInterviewService.expireInterviewIfNeeded({
                id: invite.session_id,
                invitation_id: invite.id,
                status: invite.session_status,
                ends_at: invite.session_ends_at,
              });
            } catch (error) {
              // Interview expired, don't show it
              if (error.statusCode === 400) {
                continue;
              }

              throw error;
            }
          }

          const job = await app.jobService.getJobById(invite.company_id, {
            id: invite.job_id,
          });

          if (!job || job.is_active !== 1) {
            continue;
          }

          jobs.push({
            invite,
            job,
            resumeSession:
              invite.session_status === "in_progress"
                ? {
                    uniqueId: invite.session_unique_id,
                    startedAt: invite.session_started_at,
                    endsAt: invite.session_ends_at,
                  }
                : null,
          });
        }

        return {
          jobs,
        };
      } catch (error) {
        console.error("Dashboard data fetch error:", error);
        throw error;
      }
    },
    getJobDetail: async (candidate, inviteUniqueId) => {
      const [rows] = await app.mysql.query(
        `SELECT 
      i.id, 
      i.uniqueId, 
      i.job_id, 
      i.company_id, 
      i.first_name, 
      i.last_name, 
      i.email, 
      i.phone_code, 
      i.phone_number, 
      i.status,
      i.expiry_date,
      c.id AS country_id,
      c.name AS country_name,
      c.dial AS country_phone_code
   FROM invitations i
   LEFT JOIN countries c ON i.phone_code = c.id
   WHERE i.uniqueId = ?
   AND LOWER(i.email) = LOWER(?)
   LIMIT 1`,
        [inviteUniqueId, candidate.email],
      );

      if (rows.length === 0) {
        const error = new Error("Invitation not found");
        error.statusCode = 404;
        throw error;
      }

      const invitation = rows[0];

      if (
        invitation.expiry_date &&
        new Date(invitation.expiry_date) < new Date()
      ) {
        const error = new Error("Invitation expired");
        error.statusCode = 400;
        throw error;
      }

      const jobDetail = await app.jobService.getJobById(invitation.company_id, {
        id: invitation.job_id,
      });

      const [retakeRows] = await Promise.all([
        app.mysql.query(
          `SELECT question_id, retakes 
       FROM invite_retakes 
       WHERE invite_id = ?`,
          [invitation.id],
        ),
      ]);

      const retakesLeft = retakeRows[0].map((row) => ({
        question_id: row.question_id,
        retakes: row.retakes,
      }));

      return {
        invitationDetail: invitation,
        jobDetail,
        retakesLeft,
      };
    },
    decreaseRetake: async ({ invite_id, question_id }) => {
      if (!invite_id || !question_id) {
        throw new Error("invite_id & question_id are required");
      }

      const [result] = await app.mysql.query(
        `
    UPDATE invite_retakes
    SET retakes = retakes - 1
    WHERE invite_id = ? 
      AND question_id = ?
      AND retakes > 0
    `,
        [invite_id, question_id],
      );

      if (result.affectedRows === 0) {
        throw new Error("No retakes left or invalid invite/question");
      }

      const [[row]] = await app.mysql.query(
        `
    SELECT question_id, retakes
    FROM invite_retakes
    WHERE invite_id = ? AND question_id = ?
    LIMIT 1
    `,
        [invite_id, question_id],
      );

      return row;
    },
  };
  return service;
}
