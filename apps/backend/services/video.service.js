import { validateFile } from "../utils/upload.utils.js";
import { formatVideo } from "../utils/video.utils.js";

export default function videoService(app) {
  const service = {
    uploadVideo: async ({ companyId, fileBuffer, fileName, displayName }) => {
      if (!fileBuffer) {
        throw new Error("Video is required");
      }
      validateFile(fileName, fileBuffer, "video");

      const normalizedDisplayName =
        displayName?.trim().replace(/\s+/g, " ") || fileName;

      await service.checkDisplayNameExists(normalizedDisplayName, companyId);

      let result;
      try {
        result = await app.cloudinary.upload(fileBuffer, "video-library", {
          resource_type: "video",
          eager_thumb: true,
        });
      } catch (err) {
        throw new Error("Failed to upload video");
      }

      try {
        const [row] = await app.mysql.query(
          `INSERT INTO videos 
          (company_id, file_original_name, cloudinary_public_id, cloudinary_video_url, 
          cloudinary_optimized_video_url, cloudinary_stream_url, cloudinary_thumbnail_url, 
          display_name, is_recorded) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            companyId,
            fileName,
            result.public_id,
            result.mp4_url,
            result.optimized_url,
            result.stream_url,
            result.thumbnail_url,
            normalizedDisplayName,
            false,
          ],
        );

        return await service.getVideoById(companyId, row.insertId);
      } catch (err) {
        if (err.code === "ER_DUP_ENTRY") {
          const error = new Error("Display name already exists");
          error.statusCode = 400;
          throw error;
        }
        throw err;
      }
    },

    checkDisplayNameExists: async (
      displayName,
      companyId,
      excludeId = null,
    ) => {
      if (!displayName) return;

      const normalized = displayName.trim();

      let query = `
        SELECT id FROM videos 
        WHERE LOWER(display_name) = LOWER(?) 
        AND company_id = ?
      `;
      const params = [normalized, companyId];

      if (excludeId) {
        query += ` AND id != ?`;
        params.push(excludeId);
      }

      const [existing] = await app.mysql.query(query, params);

      if (existing.length > 0) {
        const error = new Error("Display name already exists");
        error.statusCode = 400;
        throw error;
      }
    },

    getVideos: async (companyId, { limit, offset }) => {
      // const [rows] = await app.mysql.query(
      //   "SELECT * FROM videos WHERE company_id = ? ORDER BY created_at LIMIT ? OFFSET ?",
      //   [companyId, limit, offset],
      // );

      const [[{ total }]] = await app.mysql.query(
        "SELECT COUNT(*) AS total FROM videos WHERE company_id = ?",
        [companyId],
      );

      const [rows] = await app.mysql.query(
        `SELECT * FROM videos WHERE company_id = ? ORDER BY created_at DESC`,
        [companyId],
      );

      return { total, videos: rows.map(formatVideo) };
    },

    getVideoById: async (companyId, id) => {
      const [rows] = await app.mysql.query(
        `SELECT * FROM videos WHERE id = ? AND company_id = ?`,
        [id, companyId],
      );

      const video = rows[0];
      if (!video) {
        const error = new Error("Video not found");
        error.statusCode = 404;
        throw error;
      }

      return formatVideo(video);
    },

    updateVideo: async (
      companyId,
      id,
      { displayName, fileBuffer, fileName },
    ) => {
      const video = await service.getVideoById(companyId, id);

      const fields = [];
      const values = [];

      // Handle display name update
      if (displayName !== undefined) {
        const normalized = displayName.trim().replace(/\s+/g, " ");
        await service.checkDisplayNameExists(normalized, companyId, id); // ✅ exclude current id
        fields.push("display_name = ?");
        values.push(normalized);
      }

      // Handle video file replacement
      if (fileBuffer) {
        if (!fileName) {
          const error = new Error("fileName is required when replacing video");
          error.statusCode = 400;
          throw error;
        }

        validateFile(fileName, fileBuffer, "video");

        let result;
        try {
          result = await app.cloudinary.update(
            fileBuffer,
            video.cloudinary_public_id, // ✅ replace same asset
            { resource_type: "video", eager_thumb: true },
          );
        } catch (err) {
          throw new Error("Failed to update video on Cloudinary");
        }

        fields.push(
          "file_original_name = ?",
          "cloudinary_video_url = ?",
          "cloudinary_optimized_video_url = ?",
          "cloudinary_stream_url = ?",
          "cloudinary_thumbnail_url = ?",
        );
        values.push(
          fileName,
          result.mp4_url,
          result.optimized_url,
          result.stream_url,
          result.thumbnail_url,
        );
      }

      if (fields.length === 0) {
        const error = new Error("No fields to update");
        error.statusCode = 400;
        throw error;
      }

      values.push(id, companyId);

      await app.mysql.query(
        `UPDATE videos SET ${fields.join(", ")} WHERE id = ? AND company_id = ?`,
        values,
      );

      return await service.getVideoById(companyId, id); // ✅ was service.getVideo (wrong name)
    },

    deleteVideo: async (companyId, id) => {
      const video = await service.getVideoById(companyId, id);

      try {
        await app.cloudinary.destroy(video.cloudinary_public_id, "video"); // ✅ resource_type video
      } catch (err) {
        throw new Error("Failed to delete video from Cloudinary");
      }

      await app.mysql.query(
        `DELETE FROM videos WHERE id = ? AND company_id = ?`,
        [id, companyId],
      );

      return true;
    },
  };

  return service;
}
