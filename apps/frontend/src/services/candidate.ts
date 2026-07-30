import {
  CandidateInviteJobDetail,
  DecreaseRetakeResponse,
  SaveAttemptResponse,
  CandidateSignupPayload,
  BaseUser,
  CandidateDashboardDataResponse,
} from "@/types/candidate";
import { baseApi } from "./baseRTK";
import { ApiResponse } from "@/types/common";

export const candidateApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    candidateSignup: builder.mutation<ApiResponse, CandidateSignupPayload>({
      query: (data) => ({
        url: "/candidate/signup",
        method: "POST",
        body: data,
      }),
    }),
    candidateForgotPassword: builder.mutation<ApiResponse, { email: string }>({
      query: (data) => ({
        url: "/candidate/forgot-password",
        method: "POST",
        body: data,
      }),
    }),
    candidateResetPassword: builder.mutation<
      ApiResponse,
      { token: string; password: string }
    >({
      query: (data) => ({
        url: "/candidate/reset-password",
        method: "POST",
        body: data,
      }),
    }),
    candidateResendVerification: builder.mutation<
      ApiResponse,
      { email: string }
    >({
      query: (data) => ({
        url: "/candidate/resend-verification",
        method: "POST",
        body: data,
      }),
    }),
    candidateUpdateProfile: builder.mutation<ApiResponse<BaseUser>, FormData>({
      query: (data) => ({
        url: "/candidate/update-profile",
        method: "PATCH",
        body: data,
      }),
    }),
    candidateChangePassword: builder.mutation<
      ApiResponse,
      { old_password: string; new_password: string }
    >({
      query: (data) => ({
        url: "/candidate/change-password",
        method: "POST",
        body: data,
      }),
    }),
    candidateGetDashboardData: builder.query<ApiResponse<CandidateDashboardDataResponse>, void>({
      query: () => "/candidate/dashboard",
    }),
    getCandidateInviteJobDetail: builder.query<
      ApiResponse<CandidateInviteJobDetail>,
      number
    >({
      query: (id) => `/candidate/job-detail/${id}`,
    }),
    saveAttempt: builder.mutation<ApiResponse<SaveAttemptResponse>, FormData>({
      query: (data) => ({
        url: `/candidate/save-attempt`,
        method: "POST",
        body: data,
      }),
    }),
    decreaseRetake: builder.mutation<
      ApiResponse<DecreaseRetakeResponse>,
      {
        invite_id: number;
        question_id: number;
      }
    >({
      query: (data) => ({
        url: `/candidate/decrease-retake`,
        method: "POST",
        body: data,
      }),
    }),
  }),
});

export const {
  useCandidateSignupMutation,
  useCandidateForgotPasswordMutation,
  useCandidateResetPasswordMutation,
  useCandidateResendVerificationMutation,
  useCandidateUpdateProfileMutation,
  useCandidateChangePasswordMutation,
  useCandidateGetDashboardDataQuery,
  useGetCandidateInviteJobDetailQuery,
  useSaveAttemptMutation,
  useDecreaseRetakeMutation,
} = candidateApi;
