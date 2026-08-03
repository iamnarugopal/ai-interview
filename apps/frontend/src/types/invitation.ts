import { VideoProps } from "./video";

export interface CreateInvitationPayload {
  job_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_code: number;
  phone_number: string;
}

export interface Invitation {
  id: number;
  uniqueId: string;
  job_id: number;
  company_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_code: number;
  phone_number: string;
  status: number;
  expiry_date: string;
  created_at: string;
  updated_at: string;
  country_name: string;
  country_dial: string;
}

export interface CandidateInvitation {
  id: number;
  uniqueId: string;
  slug: string;
  company_id: number;
  title: string;
  employment_type: string;
  experience_min: number;
  experience_max: number;
  work_mode: string;
  location: string;
  openings: number;
  description: string | null;
  created_at: string;
  updated_at: string;
  is_active: number;
  deleted_at: null;
  candidate_thinking_time: number;
  candidate_max_ans_time: number;
  theme_id: null;
  question_retakes: number;
  invitation_id: number;
  invitation_status: number;
  expiry_date: string;
  invited_at: string;
}

export interface GetInvitationResponse {
  invitations: Invitation[];
  invitedCount: number;
  readyForReviewCount: number;
  shortlistedCount: number;
  rejectedCount: number;
}

export interface UpdateInvitationPayload {
  id: number;
  data: {
    status: number;
  };
}

export interface InvitationAttempt {
  id: number;
  question_id: number;
  question: string;
  question_explanation: string;
  question_video_id: number;
  answer_video_id: number;
  invite_id: number;
  created_at: string;
  updated_at: string;
}

export interface ReviewDetail {
  id: number;
  invite_id: number;
  rating: string;
  review: string;
  created_at: string;
  updated_at: string;
}

export interface AttemptDetail {
  attempt: InvitationAttempt;
  questionVideo: VideoProps;
  answerVideo: Omit<VideoProps, "company_id" | "display_name" | "is_recorded">;
}

export interface GetAttemptDetailResponse {
  inviteDetail: Invitation;
  attemptDetail: AttemptDetail[];
  reviewDetail: ReviewDetail | null;
}

export interface UpdateInvitationStatusResponse {
  status: number;
}
