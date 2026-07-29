export const isHls = (src: string) => {
  return src.includes(".m3u8");
};

export const isBlob = (src: string) => {
  return src.startsWith("blob:");
};

export const getExtension = (type: string) => {
  if (type.includes("mp4")) return "mp4";
  if (type.includes("webm")) return "webm";
  return "webm";
};
