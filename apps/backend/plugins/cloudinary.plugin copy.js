import fp from "fastify-plugin";
import { v2 as cloudinary } from "cloudinary";

export default fp(async (app) => {
  cloudinary.config({
    cloud_name: app.config.CLOUDINARY_CLOUD_NAME,
    api_key: app.config.CLOUDINARY_API_KEY,
    api_secret: app.config.CLOUDINARY_API_SECRET,
  });
  const buildResult = (result) => {
    const streamUrl = cloudinary.url(result.public_id, {
      resource_type: "video",
      streaming_profile: "auto",
      format: "m3u8",
      secure: true,
    });
    const optimizedUrl = cloudinary.url(result.public_id, {
      resource_type: "video",
      quality: "auto",
      fetch_format: "auto",
      secure: true,
    });
    return {
      public_id: result.public_id,
      mp4_url: result.secure_url,
      optimized_url: optimizedUrl,
      stream_url: streamUrl,
      thumbnail_url: result.eager?.[0]?.secure_url || null,
      filename: result.original_filename,
      resource_type: result.resource_type,
      format: result.format,
      size: result.bytes,
      duration: result.duration || null,
    };
  };

  const buildEagerOptions = (eager_thumb) =>
    eager_thumb
      ? {
          eager: [
            {
              width: 400,
              height: 225,
              crop: "fill",
              format: "jpg",
              start_offset: "auto",
            },
          ],
          eager_async: false,
        }
      : {};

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

  const upload = (buffer, folder, options = {}) => {
    const {
      resource_type = "auto",
      eager_thumb = false,
      ...extraOptions
    } = options;
    return streamUpload(buffer, {
      folder: `talent-cam/${folder}`,
      resource_type,
      ...buildEagerOptions(eager_thumb),
      ...extraOptions,
    });
  };

  const update = (buffer, publicId, options = {}) => {
    const {
      resource_type = "auto",
      eager_thumb = false,
      ...extraOptions
    } = options;
    return streamUpload(buffer, {
      public_id: publicId,
      overwrite: true,
      invalidate: true,
      resource_type,
      ...buildEagerOptions(eager_thumb),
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
