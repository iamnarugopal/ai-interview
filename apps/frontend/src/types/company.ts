import { BaseUser, CandidateSignupPayload } from "./candidate";
import { Country } from "./common";

export interface Company extends BaseUser {
  organization_name: string;
}

export interface CompanySignupPayload extends CandidateSignupPayload {
  organization_name: string;
}

export type UpdateProfilePayload = Partial<
  Pick<
    Company,
    "organization_name" | "first_name" | "last_name" | "phone_number"
  >
> & {
  country_id?: number;
  profile_picture?: File;
};

export interface DashboardDataResponse {
  jobs_count: number;
  themes_count: number;
  candidates_count: number;
}
