export default function themeService(app) {
  const formatTheme = (theme) => ({
    id: theme.id,
    title: theme.title,
    company_name: theme.company_name,
    logo: theme.logo,
    theme_color: theme.theme_color,
    is_default: theme.is_default,
    company_id: theme.company_id,
    created_at: theme.created_at,
    updated_at: theme.updated_at,
  });

  const service = {
    // ✅ Create theme
    createTheme: async (companyId, data) => {
      const { title, company_name, logo, theme_color, is_default } = data;

      const [existing] = await app.mysql.query(
        `SELECT id FROM themes WHERE title = ? AND company_id = ?`,
        [title, companyId],
      );

      if (existing.length > 0) {
        const error = new Error("Theme title already exists");
        error.statusCode = 400;
        throw error;
      }

      // If is_default is true, unset other defaults first
      if (is_default === "1" || is_default === 1) {
        await app.mysql.query(
          `UPDATE themes SET is_default = 0 WHERE company_id = ?`,
          [companyId],
        );
      }

      const [result] = await app.mysql.query(
        `INSERT INTO themes 
        (title, company_name, logo, theme_color, company_id, is_default) 
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
          title,
          company_name || null,
          logo || null,
          theme_color || null,
          companyId,
          is_default == 1 ? 1 : 0,
        ],
      );

      return await service.getTheme(companyId, result.insertId);
    },

    // ✅ Get all themes
    getThemes: async (companyId) => {
      const [rows] = await app.mysql.query(
        `SELECT * FROM themes WHERE company_id = ? ORDER BY is_default DESC, created_at DESC`,
        [companyId],
      );

      return rows.map(formatTheme);
    },

    getTheme: async (companyId, id) => {
      const [rows] = await app.mysql.query(
        `SELECT * FROM themes WHERE id = ? AND company_id = ?`,
        [id, companyId],
      );

      const theme = rows[0];
      if (!theme) {
        const error = new Error("Theme not found");
        error.statusCode = 404;
        throw error;
      }

      return formatTheme(theme);
    },

    // ✅ Update theme
    updateTheme: async (companyId, id, data) => {
      console.log(companyId, id, data);
      
      await service.getTheme(id, companyId);
      if (data.title) {
        await service.checkTitleExists(data.title, companyId, id); 
      }
      const allowedFields = [
        "title",
        "company_name",
        "logo",
        "theme_color",
        "is_default",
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

      // If setting as default, unset others first
      if (data.is_default === "true" || data.is_default === true) {
        await app.mysql.query(
          `UPDATE themes SET is_default = 0 WHERE company_id = ?`,
          [companyId],
        );
      }

      values.push(id, companyId);

      await app.mysql.query(
        `UPDATE themes SET ${fields.join(", ")} WHERE id = ? AND company_id = ?`,
        values,
      );

      return await service.getTheme(id, companyId);
    },

    // ✅ Delete theme
    deleteTheme: async (companyId, id) => {
      // Check theme exists and belongs to company
      await service.getTheme(id, companyId);

      await app.mysql.query(
        `DELETE FROM themes WHERE id = ? AND company_id = ?`,
        [id, companyId],
      );

      return true;
    },
    checkTitleExists: async (companyId, title, excludeId = null) => {
      let query = `SELECT id FROM themes WHERE title = ? AND company_id = ?`;
      const params = [title, companyId];
      if (excludeId) {
        query += ` AND id != ?`;
        params.push(excludeId);
      }
      const [existing] = await app.mysql.query(query, params);
      if (existing.length > 0) {
        const error = new Error("Theme title already exists");
        error.statusCode = 400;
        throw error;
      }
    },
  };

  return service;
}
