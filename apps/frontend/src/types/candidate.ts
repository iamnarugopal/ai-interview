import { Invitation } from "./invitation";
import { JobProps } from "./job";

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
  | "loading"
  | "loaded"
  | "watching"
  | "playing"
  | "pause"
  | "completed";
