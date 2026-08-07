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
  unique_id: string;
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
  job_title?: string;
  job_unique_id?: string;
}

export interface CandidateInvitation {
  id: number;
  unique_id: string;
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
  theme_id: null;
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
  closedCount: number;
}

export interface GetCompanyCandidatesResponse extends GetInvitationResponse {
  allCount: number;
}

export interface UpdateInvitationPayload {
  id: number;
  data: {
    status: number;
  };
}

export interface ReviewDetail {
  id: number;
  invite_id: number;
  rating: string;
  review: string;
  created_at: string;
  updated_at: string;
}

export interface InterviewSessionSummary {
  id: number;
  unique_id: string;
  status: string;
  duration_seconds: number | null;
  minimum_questions: number | null;
  total_questions: number | null;
  total_answered: number | null;
  started_at: string | null;
  ends_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InterviewQAItem {
  question_id: number;
  question_unique_id: string;
  sequence_no: number;
  question_type: string | null;
  question_text: string;
  difficulty: string | null;
  answer_id: number | null;
  answer_unique_id: string | null;
  answer_transcript: string | null;
  answer_score: number | null;
  answer_quality: string | null;
  ai_feedback: string | null;
  answer_duration_seconds: number | null;
}

export interface InterviewMediaItem {
  media_type: "camera" | "screen";
  merge_status: "pending" | "processing" | "ready" | "failed";
  video_url: string | null;
  stream_url: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  error_message: string | null;
  updated_at: string | null;
}

export interface InterviewMediaBundle {
  camera: InterviewMediaItem | null;
  screen: InterviewMediaItem | null;
}

export type InterviewRecommendation =
  | "strong_hire"
  | "hire"
  | "consider"
  | "no_hire";

export interface InterviewResultDetail {
  id: number;
  session_id: number;
  overall_score: number | null;
  technical_score: number | null;
  communication_score: number | null;
  relevance_score: number | null;
  strengths: string | null;
  weaknesses: string | null;
  summary: string | null;
  recommendation: InterviewRecommendation | null;
  generated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GetAttemptDetailResponse {
  inviteDetail: Invitation;
  reviewDetail: ReviewDetail | null;
  session: InterviewSessionSummary | null;
  qa: InterviewQAItem[];
  media: InterviewMediaBundle;
  result: InterviewResultDetail | null;
}

export interface UpdateInvitationStatusResponse {
  status: number;
}

export interface LookupCandidateCountry {
  id: number;
  name: string;
  dial: string;
}

export interface LookupCandidate {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string | null;
  phone_code: number | null;
  country: LookupCandidateCountry | null;
}

export interface LookupCandidateResponse {
  exists: boolean;
  candidate: LookupCandidate | null;
}
