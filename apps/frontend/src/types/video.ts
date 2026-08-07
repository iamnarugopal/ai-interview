export interface MediaDevicesState {
  videoInputs: MediaDeviceInfo[];
  audioInputs: MediaDeviceInfo[];
}

export type CandidateStatus =
  | "idle"
  | "thinking"
  | "manual-countdown"
  | "recording"
  | "submitting"
  | "question"
  | "completed";
