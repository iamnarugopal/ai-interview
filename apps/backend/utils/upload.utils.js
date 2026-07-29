const ALLOWED_EXTENSIONS = {
  image: ["jpg", "jpeg", "png", "webp", "svg"],
  video: ["mp4", "mov", "avi", "mkv", "webm"],
  document: ["pdf", "doc", "docx"],
};

const MAX_SIZES = {
  logo: 1 * 1024 * 1024, // 1MB
  image: 5 * 1024 * 1024, // 5MB
  document: 10 * 1024 * 1024, // 10MB
  video: 50 * 1024 * 1024, //50MB
};

export const validateFile = (filename, buffer, type = "image") => {
  const extType = ["logo"].includes(type) ? "image" : type;
  const ext = filename.split(".").pop().toLowerCase();
  if (!ALLOWED_EXTENSIONS[extType].includes(ext)) {
    const error = new Error(
      `Invalid file type. Allowed: ${ALLOWED_EXTENSIONS[extType].join(", ")}`,
    );
    error.statusCode = 400;
    throw error;
  }
  if (buffer.length > MAX_SIZES[type]) {
    const error = new Error(
      `File too large. Max size: ${MAX_SIZES[type] / (1024 * 1024)}MB`,
    );
    error.statusCode = 400;
    throw error;
  }
  return true;
};

export const getPublicId = (url) => {
  const parts = url.split("/");
  const filename = parts.pop().split(".")[0];
  const folder = parts.slice(parts.indexOf("upload") + 2).join("/");
  return `${folder}/${filename}`;
};
