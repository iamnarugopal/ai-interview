export interface VideoProps {
  id: number;
  company_id: number;
  display_name: string;
  file_original_name: string;
  cloudinary_public_id: string;
  cloudinary_video_url: string;
  cloudinary_optimized_video_url: string;
  cloudinary_stream_url: string;
  cloudinary_thumbnail_url: string;
  is_recorded: number;
  created_at: string;
  updated_at: string;
}
export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
}
export interface VideoResponse {
  pagination: Pagination;
  videos: VideoProps[];
}

export type Status =
  | "idle"
  | "permission"
  | "ready"
  | "countdown"
  | "recording"
  | "preview";

export interface MediaDevicesState {
  videoInputs: MediaDeviceInfo[];
  audioInputs: MediaDeviceInfo[];
}

export type CandidateStatus =
  | "idle"
  | "thinking"
  | "manual-countdown"
  | "recording"
  | "submitting"
  | "question"
  | "completed";
