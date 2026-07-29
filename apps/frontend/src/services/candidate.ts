import {
  CandidateInviteJobDetail,
  DecreaseRetakeResponse,
  SaveAttemptResponse,
} from "@/types/candidate";
import { baseApi } from "./baseRTK";
import { ApiResponse } from "@/types/common";

export const candidateApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
  useGetCandidateInviteJobDetailQuery,
  useSaveAttemptMutation,
  useDecreaseRetakeMutation,
} = candidateApi;
