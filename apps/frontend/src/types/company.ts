import { Country } from "./common";

export interface Company {
  id: number;
  organization_name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  profile_picture: string;
  country: Country;
}

export type SignupPayload = Pick<
  Company,
  "organization_name" | "first_name" | "last_name" | "email" | "phone_number"
> & {
  password: string;
  country_id: number;
  recaptcha_token: string;
};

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
  videos_count: number;
  themes_count: number;
}
