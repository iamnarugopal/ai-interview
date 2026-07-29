import { ThemeProps } from "./theme";

// export type InputArray = [string, string][];
// export type OutputArray = { label: string; value: string }[];

// export interface MediaPermissionsOptions {
//   video?: boolean | { deviceId?: string }; // Request camera access
//   audio?: boolean | { deviceId?: string }; // Request microphone access
//   speaker?: boolean | { deviceId?: string }; // Request spekear access
// }

// export interface MediaCategorizedDevices {
//   videoInputs?: MediaDeviceInfo[];
//   audioInputs?: MediaDeviceInfo[];
//   audioOutputs?: MediaDeviceInfo[];
// }

// export interface interviewSelectedMediaDevices {
//   video_input: string;
//   audio_input: string;
//   audio_output: string;
// }

// export interface CommonReducerProps {
//   interviewMediaDevices: interviewSelectedMediaDevices | null;
//   interviewJobData: InvitationDataProps | null;
//   isInterviewJobDataLoading: boolean;
//   isFormDirty: boolean;
// }

// export interface PaginationProps {
//   current_page: number;
//   first_page_url: string;
//   from: string | null;
//   last_page: number;
//   last_page_url: string;
//   links: {
//     url: string | null;
//     label: string;
//     active: false;
//   }[];
//   next_page_url: string | null;
//   path: string;
//   per_page: number;
//   prev_page_url: string | null;
//   to: string | null;
//   total: number;
// }

// export interface JobPostedByProps {
//   id: number;
//   unique_id: string;
//   name: string;
//   slug: string;
// }

// export interface JobTag {
//   id: number;
//   job_id: number;
//   tag: string;
// }
// export interface JobQuestionProp {
//   id: number;
//   job_id: number;
//   question: string;
//   question_video: string;
//   question_video_thumb: string;
//   question_explanation: string;
//   sort: 1;
//   created_by: number;
//   created_at: string;
//   updated_at: string;
//   retakes: {
//     id: number;
//     invite_id: number;
//     question_id: number;
//     retakes: number | string;
//   };
// }

// export interface JobProps {
//   id: number;
//   uniqueID: string;
//   slug: string;
//   company_id: number;
//   title: string;
//   description: null;
//   created_at: string;
//   updated_at: string;
//   is_active: number;
//   deleted_at: string | null;
//   candidate_thinking_time: null;
//   candidate_max_ans_time: null;
//   theme: ThemeProps;
//   theme_id: null;
//   question_retakes: null;
//   posted_by: number;
//   last_updated_by: number;
//   intro_video: string | null;
//   intro_video_thumb: string | null;
//   farewell_video: string | null;
//   human_date: string;
//   formatted_created_at: string;
//   formatted_expired_at: string;
//   job_tags: JobTag[];
//   job_posted_by: JobPostedByProps;
//   invites_sent_count?: number;
//   invites_to_evaluate_count?: number;
//   invites_shortlisted_count?: number;
//   invites_discarded_count?: number;
//   job_questions: JobQuestionProp[];
//   post_for_others: number;
//   organization_name: string | null;
//   job_questions_count: number;
// }

// export interface JobDataProps extends PaginationProps {
//   data: JobProps[];
// }

// export interface JobListProps {
//   success: boolean;
//   message: string;
//   jobs: JobDataProps;
//   activeJobsCount: number;
//   inActiveJobsCount: number;
// }

// export interface State {
//   id: number;
//   state_name: string;
//   state?: string;
//   slug?: string;
// }

// export interface Denomination {
//   id: number;
//   name: string;
// }

// export interface OrganizationTypes {
//   id: number;
//   title: string;
// }

// export interface OrganizationSize {
//   id: number;
//   range: string;
// }

// export interface QuestionResponse {
//   question: string;
// }

// export interface CompanyVideo {
//   id: number;
//   company_id: number;
//   job_id: number;
//   file: string;
//   is_embed: number;
//   embed_type: string;
//   embed_code: string | TrustedHTML;
//   type: string;
//   created_at: string;
//   updated_at: string;
// }

// export interface InputArraySelect {
//   data: any;
//   labelKey?: string;
//   valueKey?: string;
// }

// export interface InterviewAttemptedQuestion {
//   id: number;
//   job_id: number;
//   company_id: number;
//   question_id: number;
//   question: string;
//   question_explanation: string;
//   question_video: string;
//   answer_video: string;
//   invite_id: number;
//   created_at: string;
//   updated_at: string;
// }

// export interface InviteReviewProps {
//   id: number;
//   invite_id: number;
//   job_id: number;
//   company_id: number;
//   reviewed_by: number;
//   rating: number;
//   review: string;
//   created_at: string;
//   updated_at: string;
// }

// export interface InvitationDataProps {
//   attemptedQuestions: number[];
//   invite: {
//     id: number;
//     uniqueId: string;
//     job_id: number;
//     company_id: number;
//     first_name: string;
//     last_name: string;
//     email: string;
//     phone_code: number;
//     phone_number: string;
//     status: number;
//     created_at: string;
//     updated_at: string;
//     expiry_date: string;
//     company: {
//       id: number;
//       name: string;
//     };
//     job: JobProps;
//     invite_attempts: InterviewAttemptedQuestion[];
//     is_expired: boolean;
//     invite_reviews: InviteReviewProps[];
//     ia_id?: number | null; // MinistryHire Applicant ID
//   };
//   success: boolean;
//   message: string;
// }

// export interface Video {
//   id: number;
//   filename: string;
//   file_original_name: string;
//   video_thumb: string;
//   created_at: string;
//   updated_at: string;
//   formatted_created_at: string;
//   filename_raw: string;
//   is_recorded: number;
//   original_video: string;
//   display_name: string;
// }

// export interface VideoApiResponse {
//   success: boolean;
//   message: string;
//   videos: {
//     current_page: number;
//     first_page_url: string;
//     from: number;
//     last_page: number;
//     last_page_url: string;
//     links: {
//       url: string | null;
//       label: string;
//       active: boolean;
//     }[];
//     next_page_url: string | null;
//     prev_page_url: string | null;
//     per_page: number;
//     to: number;
//     total: number;
//     data: Video[];
//   };
// }

///  Below types are used and tested

export interface CommonReducerProps {
  isFormDirty: boolean;
  videoDeviceId: string | null;
  audioDeviceId: string | null;
}

export type FileExtension =
  | "jpg"
  | "jpeg"
  | "png"
  | "webp"
  | "pdf"
  | "doc"
  | "docx"
  | "mp4"
  | "ogg"
  | "zip"
  | "rar"
  | "webm"
  | "xlsx"
  | "xls"
  | "mov"
  | "avi"
  | "mkv";

export interface SelectDataProps {
  [key: string]: string | number;
  label: string;
  value: string | number;
}

export interface ApiResponse<T = never> {
  success: boolean;
  message: string;
  data?: T;
}

export interface Country {
  id: number;
  name: string;
  iso: string;
  iso3: string;
  dial: string;
  currency: string;
  currency_name: string;
}
