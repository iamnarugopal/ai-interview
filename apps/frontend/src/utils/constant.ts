import { SelectDataProps } from "@/types/common";

export const YesOrNoOptions: SelectDataProps[] = [
  {
    label: "Yes",
    value: 1,
  },
  {
    label: "No",
    value: 0,
  },
];

export const CandidateThinkingTime: SelectDataProps[] = [
  {
    label: "None",
    value: 0,
  },
  {
    label: "15 Seconds",
    value: 15,
  },
  {
    label: "30 Seconds",
    value: 30,
  },
  {
    label: "1 Minute",
    value: 60,
  },
  {
    label: "Unlimited",
    value: "unlimited",
  },
];

export const CandidateMaxAnswerLengthPerQuestion: SelectDataProps[] = [
  {
    label: "1 Minute",
    value: 60,
  },
  {
    label: "2 Minutes",
    value: 120,
  },
  {
    label: "3 Minutes",
    value: 180,
  },
];

export const QuestionRetakes: SelectDataProps[] = [
  {
    label: "None",
    value: 0,
  },
  {
    label: "1 Retake",
    value: 1,
  },
  {
    label: "2 Retakes",
    value: 2,
  },
  {
    label: "3 Retakes",
    value: 3,
  },
  {
    label: "Unlimited",
    value: "unlimited",
  },
];

export const InvitationStatus = {
  invited: 1,
  evaluate: 2,
  shortlisted: 3,
  discarded: 4,
} as const;
