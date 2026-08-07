import { Company } from "./company";
import { ThemeProps } from "./theme";

export interface Question {
  id: number;
  job_id: number;
  question: string;
  question_explanation: string;
  sort: number;
  created_at: string;
  updated_at: string;
}

export interface JobProps {
  id: number;
  unique_id: string;
  slug: string;
  company_id: number;
  title: string;
  description: string;
  created_at: string;
  updated_at: string;
  is_active: number;
  deleted_at: string | null;
  theme_id: number | null;
  job_questions: Question[];
  theme: ThemeProps;
  company: Company;
  employment_type: string;
  work_mode: string;
  experience_min: number;
  experience_max: number;
  location: string;
  openings: number;
}

export type CreateJobResponse = Pick<JobProps, "unique_id" | "slug" | "title">;
export type CreateJobPayload = Pick<JobProps, "title">;

export interface JobWithInvitationCountProps {
  job: JobProps;
  invited_count: number;
  ready_for_review_count: number;
  shortlisted_count: number;
  closed_count: number;
}

export interface JobResponse {
  jobs: JobWithInvitationCountProps[];
  activeJobsCount: number;
  inactiveJobsCount: number;
}

type QuestionPayload = Omit<
  Pick<Question, "id" | "question" | "question_explanation" | "sort">,
  "id"
> & {
  id?: number;
};

export type UploadJobPayload = Pick<
  JobProps,
  | "title"
  | "description"
  | "theme_id"
  | "employment_type"
  | "experience_min"
  | "experience_max"
  | "openings"
  | "location"
  | "work_mode"
> & {
  questions?: QuestionPayload[];
};

export interface JobFormQuestionInputs {
  id?: number;
  question: string;
  question_explanation: string;
  sort: string;
}

export interface JobFormInputs {
  title: string;
  description: string;
  theme_id: string;
  employment_type: string;
  work_mode: string;
  experience_min: number;
  experience_max: number;
  location: string;
  openings: number;
}
