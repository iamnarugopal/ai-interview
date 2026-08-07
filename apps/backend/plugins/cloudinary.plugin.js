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

  /** public_id "a/b/c" → overlay "video:a:b:c" */
  const toVideoOverlay = (publicId) =>
    `video:${String(publicId).replace(/\//g, ":")}`;

  /**
   * Build a Cloudinary URL that splices chunk videos in order.
   * First id is the base; remaining ids are appended via fl_splice.
   */
  const buildConcatenateUrl = (chunkPublicIds, options = {}) => {
    if (!chunkPublicIds?.length) return null;

    const width = options.width ?? 1280;
    const height = options.height ?? 720;
    const [base, ...rest] = chunkPublicIds;

    if (!rest.length) {
      return cloudinary.url(base, {
        resource_type: "video",
        secure: true,
      });
    }

    const transformation = [
      { width, height, crop: "fill" },
      ...rest.flatMap((id) => [
        { flags: "splice", overlay: toVideoOverlay(id) },
        { width, height, crop: "fill" },
        { flags: "layer_apply" },
      ]),
    ];

    return cloudinary.url(base, {
      resource_type: "video",
      secure: true,
      transformation,
    });
  };

  const uploadFromUrl = async (sourceUrl, folder, options = {}) => {
    const {
      resource_type = "video",
      eager_thumb = true,
      ...extraOptions
    } = options;

    const result = await cloudinary.uploader.upload(sourceUrl, {
      folder: `ai-interview/${folder}`,
      resource_type,
      ...buildEagerOptions(eager_thumb, resource_type, null),
      ...extraOptions,
    });

    return buildResult(result);
  };

  /**
   * Concatenate many chunks safely (batches to avoid URL length limits),
   * then store the result as a durable Cloudinary asset.
   */
  const concatenateVideos = async (chunkPublicIds, folder, options = {}) => {
    const {
      public_id = "final",
      batchSize = 15,
      width = 1280,
      height = 720,
      eager_thumb = true,
    } = options;

    if (!chunkPublicIds?.length) {
      throw new Error("No video chunks to concatenate");
    }

    if (chunkPublicIds.length === 1) {
      const sourceUrl = buildConcatenateUrl(chunkPublicIds, { width, height });
      return uploadFromUrl(sourceUrl, folder, {
        public_id,
        overwrite: true,
        invalidate: true,
        eager_thumb,
      });
    }

    let currentIds = [...chunkPublicIds];
    let pass = 0;
    const intermediateIds = [];

    while (currentIds.length > batchSize) {
      const nextIds = [];

      for (let i = 0; i < currentIds.length; i += batchSize) {
        const batch = currentIds.slice(i, i + batchSize);

        if (batch.length === 1) {
          nextIds.push(batch[0]);
          continue;
        }

        const concatUrl = buildConcatenateUrl(batch, { width, height });
        const intermediatePublicId = `${public_id}_tmp_${pass}_${String(i).padStart(3, "0")}`;

        const uploaded = await uploadFromUrl(concatUrl, folder, {
          public_id: intermediatePublicId,
          overwrite: true,
          invalidate: true,
          eager_thumb: false,
        });

        intermediateIds.push(uploaded.public_id);
        nextIds.push(uploaded.public_id);
      }

      currentIds = nextIds;
      pass += 1;
    }

    const finalUrl = buildConcatenateUrl(currentIds, { width, height });
    const final = await uploadFromUrl(finalUrl, folder, {
      public_id,
      overwrite: true,
      invalidate: true,
      eager_thumb,
    });

    // Best-effort cleanup of intermediate concat assets
    await Promise.allSettled(
      intermediateIds.map((id) => destroy(id, "video")),
    );

    return final;
  };

  app.decorate("cloudinary", {
    upload,
    update,
    destroy,
    buildConcatenateUrl,
    uploadFromUrl,
    concatenateVideos,
  });
});
