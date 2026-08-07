import { SelectDataProps } from "@/types/common";

export const EmploymentTypeList: SelectDataProps[] = [
  { label: "Full Time", value: "full_time" },
  { label: "Part Time", value: "part_time" },
  { label: "Contract", value: "contract" },
  { label: "Internship", value: "internship" },
  { label: "Temporary", value: "temporary" },
  { label: "Freelance", value: "freelance" },
];

export const WorkModeList: SelectDataProps[] = [
  { label: "Remote", value: "remote" },
  { label: "Hybrid", value: "hybrid" },
  { label: "On-site", value: "on_site" },
];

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

export const InvitationStatus = {
  invited: 1,
  ready_for_review: 3,
  shortlisted: 4,
  rejected: 5,
} as const;
