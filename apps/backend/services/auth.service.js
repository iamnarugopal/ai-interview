import crypto from "crypto";

export default function authService(app) {
  const getUserByField = async (field, value) => {
    const [rows] = await app.mysql.query(
      `SELECT 
        u.id,
        u.organization_name,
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
      FROM companies u
      LEFT JOIN countries c ON u.country_id = c.id
      WHERE ${field} = ?`,
      [value],
    );
    return rows[0] || null;
  };
  const formatUser = (user) => ({
    id: user.id,
    organization_name: user.organization_name,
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
      organization_name,
      first_name,
      last_name,
      email,
      password,
      country_id,
      phone_number,
    }) => {
      // 🔍 Check existing user
      const [existing] = await app.mysql.query(
        "SELECT id FROM companies WHERE email = ?",
        [email],
      );

      if (existing.length > 0) {
        const error = new Error("Company already exists");
        error.statusCode = 400;
        throw error;
      }

      // 🔐 Hash password
      const hashedPassword = await app.bcrypt.hash(password, 10);

      // 💾 Insert user
      const [result] = await app.mysql.query(
        `INSERT INTO companies 
    (organization_name, first_name, last_name, email, password, country_id, phone_number) 
    VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          organization_name || null,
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
        `SELECT id, email, first_name, email_verified FROM companies WHERE email = ?`,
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
        `UPDATE companies 
     SET email_verification_token = ?, email_verification_expires = ? 
     WHERE email = ?`,
        [token, expires, email],
      );

      return { token, email: user.email, first_name: user.first_name };
    },
    verifyEmail: async (token) => {
      const [rows] = await app.mysql.query(
        `SELECT id, email_verification_expires 
     FROM companies 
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
        `UPDATE companies 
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
        `SELECT id, email, first_name FROM companies WHERE email = ?`,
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
        `INSERT INTO company_password_reset_tokens
    (email, company_id, password_reset_token, password_reset_expires) 
    VALUES (?, ?, ?, ?)`,
        [email, user?.id, token, expires],
      );
      return { token, first_name: user.first_name };
    },
    resetPassword: async (token, newPassword) => {
      const [rows] = await app.mysql.query(
        `SELECT company_id, password_reset_expires 
     FROM company_password_reset_tokens 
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
        `UPDATE companies 
          SET password = ?
          WHERE id = ?`,
        [hashedPassword, user?.id],
      );

      await app.mysql.query(
        `DELETE FROM company_password_reset_tokens 
        WHERE password_reset_token = ?`,
        [token],
      );

      return true;
    },
    changePassword: async (userId, oldPassword, newPassword) => {
      // Get current password
      const [rows] = await app.mysql.query(
        `SELECT password FROM companies WHERE id = ?`,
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

      await app.mysql.query(`UPDATE companies SET password = ? WHERE id = ?`, [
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
        "organization_name",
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
        `UPDATE companies SET ${fields.join(", ")} WHERE id = ?`,
        values,
      );

      const user = await getUserByField("u.id", userId);
      return formatUser(user);
    },
    getDashboardData: async (companyId) => {
      try {
        const [[jobsResult], [themesResult], [candidatesResult]] =
          await Promise.all([
            app.mysql.query(
              "SELECT COUNT(*) AS count FROM jobs WHERE company_id = ? AND deleted_at IS NULL",
              [companyId],
            ),
            app.mysql.query(
              "SELECT COUNT(*) AS count FROM themes WHERE company_id = ?",
              [companyId],
            ),
            app.mysql.query(
              `SELECT COUNT(*) AS count
               FROM invitations i
               JOIN jobs j ON i.job_id = j.id
               WHERE i.company_id = ?
                 AND j.deleted_at IS NULL`,
              [companyId],
            ),
          ]);

        return {
          jobs_count: jobsResult[0]?.count || 0,
          themes_count: themesResult[0]?.count || 0,
          candidates_count: candidatesResult[0]?.count || 0,
        };
      } catch (error) {
        console.error("Dashboard data fetch error:", error);
        throw error;
      }
    },
  };
  return service;
}
