import { Company } from "./company";
import { ThemeProps } from "./theme";
import { VideoProps } from "./video";

export type VideoModalType = "intro" | "question";

export interface Tag {
  id?: number;
  job_id: number;
  tag: string;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: number;
  job_id: number;
  question: string;
  video_library_id: number;
  question_explanation: string;
  sort: number;
  created_at: string;
  updated_at: string;
  video: VideoProps;
}

export interface JobProps {
  id: number;
  uniqueID: string;
  slug: string;
  company_id: number;
  title: string;
  description: string;
  created_at: string;
  updated_at: string;
  is_active: number;
  deleted_at: string | null;
  candidate_thinking_time: string;
  candidate_max_ans_time: string;
  theme_id: number | null;
  question_retakes: number | string;
  intro_video_library_id: number;
  farewell_video_library_id: string | null;
  job_tags: Tag[];
  job_questions: Question[];
  intro_video: VideoProps;
  theme: ThemeProps;
  company: Company;
  employment_type: string;
  work_mode: string;
  experience_min: number;
  experience_max: number;
  location: string;
  openings: number;
}

export type CreateJobResponse = Pick<JobProps, "uniqueID" | "slug" | "title">;
export type CreateJobPayload = Pick<JobProps, "title">;

export interface JobWithInvitationCountProps {
  job: JobProps;
  invited_count: number;
  ready_for_review_count: number;
  shortlisted_count: number;
  rejected_count: number;
}

export interface JobResponse {
  jobs: JobWithInvitationCountProps[];
  activeJobsCount: number;
  inactiveJobsCount: number;
}

type TagPayload = Omit<Pick<Tag, "id" | "tag">, "id"> & {
  id?: number;
};

type QuestionPayload = Omit<
  Pick<
    Question,
    "id" | "video_library_id" | "question" | "question_explanation" | "sort"
  >,
  "id"
> & {
  id?: number;
};

export type UploadJobPayload = Pick<
  JobProps,
  | "title"
  | "description"
  | "candidate_thinking_time"
  | "candidate_max_ans_time"
  | "theme_id"
  | "question_retakes"
  | "employment_type"
  | "experience_min"
  | "experience_max"
  | "openings"
  | "location"
  | "work_mode"
> & {
  tags: TagPayload[];
};

export interface JobFormQuestionInputs {
  id?: number;
  video_library_id: string;
  question: string;
  question_explanation: string;
  sort: string;
}

export interface JobFormInputs {
  title: string;
  tags: {
    id?: number;
    tag: string;
  }[];
  description: string;
  candidate_thinking_time: string;
  candidate_max_ans_time: string;
  theme_id: string;
  question_retakes: string;
  employment_type: string;
  work_mode: string;
  experience_min: number;
  experience_max: number;
  location: string;
  openings: number;
}
