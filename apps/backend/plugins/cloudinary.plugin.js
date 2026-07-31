import fp from "fastify-plugin";
import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";

export default fp(async (app) => {
  cloudinary.config({
    cloud_name: app.config.CLOUDINARY_CLOUD_NAME,
    api_key: app.config.CLOUDINARY_API_KEY,
    api_secret: app.config.CLOUDINARY_API_SECRET,
  });

  const detectFormat = async (buffer) => {
    const type = await fileTypeFromBuffer(buffer);
    if (type) return type.ext; // "jpg" | "png" | "webp" | "mp4" | "webm" etc.

    // file-type can't detect SVG (it's plain text XML) — check manually
    const str = buffer.slice(0, 512).toString("utf8").trimStart();
    if (str.startsWith("<svg") || str.includes("<svg ")) return "svg";

    return null;
  };

  const buildResult = (result) => {
    const resourceType = result.resource_type; // "image" | "video" | "raw"
    const format = result.format;
    const isSvg = format === "svg";

    // ── Image-specific URLs ───────────────────────────────────────────────

    const imageOptimizedUrl =
      resourceType === "image"
        ? isSvg
          ? result.secure_url // SVG needs no optimization — serve as-is
          : cloudinary.url(result.public_id, {
              resource_type: "image",
              quality: "auto",
              fetch_format: "auto",
              secure: true,
            })
        : null;

    // ── Video-specific URLs ───────────────────────────────────────────────
    const streamUrl =
      resourceType === "video"
        ? cloudinary.url(result.public_id, {
            resource_type: "video",
            streaming_profile: "auto",
            format: "m3u8",
            secure: true,
          })
        : null;

    const videoOptimizedUrl =
      resourceType === "video"
        ? cloudinary.url(result.public_id, {
            resource_type: "video",
            video_codec: "h264", // ← re-encode to H.264
            audio_codec: "aac", // ← re-encode audio
            quality: "auto",
            format: "mp4", // ← explicit mp4, not fetch_format
            secure: true,
          })
        : null;

    const videoThumbnailUrl =
      resourceType === "video"
        ? cloudinary.url(result.public_id, {
            resource_type: "video",
            width: 400,
            height: 225,
            crop: "fill",
            format: "jpg",
            start_offset: "auto",
            secure: true,
          })
        : null;

    return {
      public_id: result.public_id,
      url: result.secure_url, // raw url — always present
      optimized_url: imageOptimizedUrl ?? videoOptimizedUrl ?? null,
      stream_url: streamUrl, // null for images
      thumbnail_url:
        result.eager?.[0]?.secure_url ?? // image eager thumb if present
        videoThumbnailUrl ?? // video — always constructed locally
        (resourceType === "image" ? result.secure_url : null),
      filename: result.original_filename,
      resource_type: resourceType,
      format: result.format,
      size: result.bytes,
      duration: result.duration || null, // null for images
      processing_status: resourceType === "video" ? "processing" : "ready",
    };
  };

  const buildEagerOptions = (eager_thumb, resource_type, format) => {
    if (!eager_thumb) return {};

    // For images: generate a resized thumbnail
    if (resource_type === "image") {
      if (format === "svg") return {};
      return {
        eager: [{ width: 400, height: 225, crop: "fill", format: "webp" }],
        eager_async: false,
      };
    }

    // For videos: generate a jpg poster frame
    if (resource_type === "video" || resource_type === "auto") {
      return {
        eager: [
          {
            width: 400,
            height: 225,
            crop: "fill",
            format: "jpg",
            start_offset: "auto",
          },
        ],
        eager_async: true,
      };
    }

    return {};
  };

  const streamUpload = (buffer, uploadOptions) => {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (error) return reject(error);
          resolve(buildResult(result));
        },
      );
      stream.end(buffer);
    });
  };

  const upload = async (buffer, folder, options = {}) => {
    const {
      resource_type = "auto",
      eager_thumb = false,
      ...extraOptions
    } = options;

    const format = await detectFormat(buffer);

    return streamUpload(buffer, {
      folder: `ai-interview/${folder}`,
      resource_type,
      ...buildEagerOptions(eager_thumb, resource_type, format),
      ...extraOptions,
    });
  };

  const update = async (buffer, publicId, options = {}) => {
    const {
      resource_type = "auto",
      eager_thumb = false,
      ...extraOptions
    } = options;

    const format = await detectFormat(buffer);

    return streamUpload(buffer, {
      public_id: publicId,
      overwrite: true,
      invalidate: true,
      resource_type,
      ...buildEagerOptions(eager_thumb, resource_type, format),
      ...extraOptions,
    });
  };

  const destroy = (publicId, resource_type = "image") => {
    return new Promise((resolve, reject) => {
      cloudinary.uploader.destroy(
        publicId,
        { resource_type },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        },
      );
    });
  };

  app.decorate("cloudinary", { upload, update, destroy });
});
