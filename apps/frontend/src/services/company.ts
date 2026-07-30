import { ApiResponse } from "@/types/common";
import { baseApi } from "./baseRTK";
import { Company, DashboardDataResponse, CompanySignupPayload } from "@/types/company";

export const companyApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    signup: builder.mutation<ApiResponse, CompanySignupPayload>({
      query: (data) => ({
        url: "/auth/signup",
        method: "POST",
        body: data,
      }),
    }),
    forgotPassword: builder.mutation<ApiResponse, { email: string }>({
      query: (data) => ({
        url: "/auth/forgot-password",
        method: "POST",
        body: data,
      }),
    }),
    resetPassword: builder.mutation<
      ApiResponse,
      { token: string; password: string }
    >({
      query: (data) => ({
        url: "/auth/reset-password",
        method: "POST",
        body: data,
      }),
    }),
    resendVerification: builder.mutation<ApiResponse, { email: string }>({
      query: (data) => ({
        url: "/auth/resend-verification",
        method: "POST",
        body: data,
      }),
    }),
    updateProfile: builder.mutation<ApiResponse<Company>, FormData>({
      query: (data) => ({
        url: "/auth/update-profile",
        method: "PATCH",
        body: data,
      }),
    }),
    changePassword: builder.mutation<
      ApiResponse,
      { old_password: string; new_password: string }
    >({
      query: (data) => ({
        url: "/auth/change-password",
        method: "POST",
        body: data,
      }),
    }),
    getDashboardData: builder.query<ApiResponse<DashboardDataResponse>, void>({
      query: () => "/auth/dashboard",
    }),
  }),
});

export const {
  useSignupMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useResendVerificationMutation,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useGetDashboardDataQuery,
} = companyApi;
