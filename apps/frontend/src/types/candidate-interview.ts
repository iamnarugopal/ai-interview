export type InterviewDifficulty = "easy" | "medium" | "hard";

export type InterviewStatus = "in_progress" | "completed";

export interface InterviewQuestion {
  uniqueId: string;
  sequence: number;
  type: string;
  text: string;
  difficulty: InterviewDifficulty | null;
  isFinal: boolean;
}

export interface InterviewSession {
  uniqueId: string;
  status: InterviewStatus;
  durationSeconds: number;
  remainingSeconds: number;
  startedAt: string;
  endsAt: string;
  totalQuestions: number;
  totalAnswered: number;
}

export interface CreateInterviewSessionResponse {
  resumed: boolean;
  session: InterviewSession;
  question: InterviewQuestion;
}

export interface SttTokenResponse {
  token: string;
}

export interface SubmitAnswerPayload {
  questionUniqueId: string;
  transcript: string;
  durationSeconds: number;
}

export interface SubmitAnswerResponse {
  completed: boolean;

  session: {
    uniqueId: string;
    status: InterviewStatus;
    remainingSeconds: number;
    totalAnswered: number;
    totalQuestions?: number;
  };

  question?: InterviewQuestion;

  outro?: {
    text: string;
  };

  answer?: {
    uniqueId: string;
  };
}

export interface MediaChunkResponse {
  id: number;
  mediaType: "camera" | "screen";
  chunkIndex: number;
  durationSeconds: number;
  url: string;
  size: number;
  format: string;
  alreadyUploaded: boolean;
}