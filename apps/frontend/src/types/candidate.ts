import { Country } from "./common";
import { Company } from "./company";
import { CandidateInvitation, Invitation } from "./invitation";
import { JobProps, JobWithInvitationCountProps } from "./job";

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

export interface CandidateDashboardJobDataResponse {
  invite: Invitation;
  job: CandidateInvitation;
  resumeSession: {
    uniqueId: string;
    startedAt: string;
    endsAt: string;
  } | null;
}

export interface CandidateDashboardDataResponse {
  jobs: CandidateDashboardJobDataResponse[];
}
