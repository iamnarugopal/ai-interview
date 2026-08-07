import { Country } from "./common";
import { Company } from "./company";
import { Invitation } from "./invitation";
import { JobProps } from "./job";
import { ThemeProps } from "./theme";

export interface BaseUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  profile_picture: string;
  country: Country;
}

export type CandidateSignupPayload = Pick<
  BaseUser,
  "first_name" | "last_name" | "email" | "phone_number"
> & {
  password: string;
  country_id: number;
  recaptcha_token: string;
};

export interface Retake {
  question_id: number;
  retakes: string;
}

export interface CandidateInviteJobDetail {
  invitationDetail: Invitation;
  jobDetail: JobProps;
  attemptedQuestions: number[];
  retakesLeft: Retake[];
}

export interface SaveAttemptResponse {
  attemptedQuestions: number[];
  isAllQuestionsCompleted: boolean;
  retakesLeft: Retake[];
}

export interface DecreaseRetakeResponse {
  question_id: number;
  retakes: string;
}

export type VideoStatus =
  "loading" | "loaded" | "watching" | "playing" | "pause" | "completed";

export type CandidateDashboardJob = Omit<JobProps, "job_questions" | "theme" | "company"> & {
  theme: ThemeProps | null;
  company: Pick<Company, "id" | "first_name" | "last_name" | "organization_name" | "email"> | null;
};

export interface CandidateDashboardJobDataResponse {
  invite: Invitation;
  job: CandidateDashboardJob;
  resumeSession: {
    uniqueId: string;
    startedAt: string;
    endsAt: string;
  } | null;
}

export interface CandidateDashboardDataResponse {
  jobs: CandidateDashboardJobDataResponse[];
}
