import { getPublicId, validateFile } from "../utils/upload.utils.js";

export default function themeController(app) {
  return {
    createTheme: async (req, reply) => {
      const companyId = req.user.id;
      const parts = req.parts();

      const fields = {};
      let fileBuffer = null;
      let fileName = null;

      // ✅ Step 1 - collect all parts first
      for await (const part of parts) {
        if (part.file) {
          const chunks = [];
          for await (const chunk of part.file) chunks.push(chunk);
          fileBuffer = Buffer.concat(chunks);
          fileName = part.filename;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      // ✅ Step 2 - validate file before upload
      if (fileBuffer) {
        validateFile(fileName, fileBuffer, "image");
      }

      await app.themeService.checkTitleExists(companyId, fields.title);

      let logoUrl = null;
      if (fileBuffer) {
        const result = await app.cloudinary.upload(fileBuffer, "theme-logos", {
          resource_type: "image", // ← explicit, not "auto"
          eager_thumb: true,
        });
        logoUrl = result.optimized_url;
      }

      // ✅ Step 5 - create theme
      const theme = await app.themeService.createTheme(companyId, {
        ...fields,
        logo: logoUrl,
      });

      return reply.send({
        data: theme,
        message: "Theme created successfully!",
      });
    },

    getThemes: async (req, reply) => {
      const companyId = req.user.id;
      const themes = await app.themeService.getThemes(companyId);
      return reply.send({ data: themes });
    },

    // ✅ Get single theme
    getTheme: async (req, reply) => {
      const { id } = req.params;
      const companyId = req.user.id;
      const theme = await app.themeService.getTheme(companyId, id);
      return reply.send({ data: theme });
    },

    updateTheme: async (req, reply) => {
      const { id } = req.params;
      const companyId = req.user.id;
      const parts = req.parts();

      const fields = {};
      let fileBuffer = null;
      let fileName = null;

      // ✅ Step 1 - collect all parts
      for await (const part of parts) {
        if (part.file) {
          const chunks = [];
          for await (const chunk of part.file) chunks.push(chunk);
          fileBuffer = Buffer.concat(chunks);
          fileName = part.filename;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      // ✅ Step 2 - validate file if provided
      if (fileBuffer) {
        validateFile(fileName, fileBuffer, "image");
      }

      // ✅ Step 3 - check title unique if title is being updated
      if (fields.title) {
        await app.themeService.checkTitleExists(companyId, id, fields.title);
      }

      // ✅ Step 4 - upload image if provided
      let logoUrl = null;
      if (fileBuffer) {
        const existingTheme = await app.themeService.getTheme(companyId, id);
        if (existingTheme.logo) {
          const publicId = getPublicId(existingTheme.logo);
          await app.cloudinary.destroy(publicId);
        }
        const result = await app.cloudinary.upload(fileBuffer, "theme-logos", {
          resource_type: "image", // ← explicit, not "auto"
          eager_thumb: true,
        });
        logoUrl = result.optimized_url;
      }

      // ✅ Step 5 - update theme
      const theme = await app.themeService.updateTheme(companyId, id, {
        ...fields,
        ...(logoUrl && { logo: logoUrl }), // only include logo if new image uploaded
      });
      return reply.send({
        data: theme,
        message: "Theme updated successfully!",
      });
    },

    // ✅ Delete theme
    deleteTheme: async (req, reply) => {
      const { id } = req.params;
      const companyId = req.user.id;
      const theme = await app.themeService.getTheme(companyId, id);
      if (theme.logo) {
        const publicId = getPublicId(theme.logo);
        await app.cloudinary.destroy(publicId);
      }
      await app.themeService.deleteTheme(companyId, id);
      return reply.send({
        message: "Theme deleted successfully!",
      });
    },
  };
}
