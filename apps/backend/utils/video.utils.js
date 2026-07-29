export const formatVideo = (video) => ({
  id: video.id,
  company_id: video.company_id,
  display_name: video.display_name,
  file_original_name: video.file_original_name,
  cloudinary_public_id: video.cloudinary_public_id,
  cloudinary_video_url: video.cloudinary_video_url,
  cloudinary_optimized_video_url: video.cloudinary_optimized_video_url,
  cloudinary_stream_url: video.cloudinary_stream_url,
  cloudinary_thumbnail_url: video.cloudinary_thumbnail_url,
  is_recorded: video.is_recorded,
  created_at: video.created_at,
  updated_at: video.updated_at,
});
