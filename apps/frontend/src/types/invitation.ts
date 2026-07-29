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

export interface GetInvitationResponse {
  invitations: Invitation[];
  invitedCount: number;
  toEvaluateCount: number;
  shortlistedCount: number;
  discardedCount: number;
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
