import {
  CreateInvitationPayload,
  GetAttemptDetailResponse,
  GetCompanyCandidatesResponse,
  GetInvitationResponse,
  LookupCandidateResponse,
  UpdateInvitationPayload,
  UpdateInvitationStatusResponse,
} from "@/types/invitation";
import { baseApi } from "./baseRTK";
import { ApiResponse } from "@/types/common";

export const invitationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createInvitation: builder.mutation<ApiResponse, CreateInvitationPayload>({
      query: (data) => ({
        url: "/invitation",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Invitations", id: "LIST" }],
    }),
    lookupCandidateByEmail: builder.query<
      ApiResponse<LookupCandidateResponse>,
      string
    >({
      query: (email) =>
        `/invitation/lookup-candidate?email=${encodeURIComponent(
          email.trim().toLowerCase(),
        )}`,
    }),
    getInvitations: builder.query<
      ApiResponse<GetInvitationResponse>,
      { job_id: string; status: string }
    >({
      query: ({ job_id, status }) =>
        `/invitation?job_id=${job_id}&status=${status}`,
      providesTags: (result) =>
        result?.data?.invitations
          ? [
              ...result.data.invitations.map(({ id }) => ({
                type: "Invitations" as const,
                id,
              })),
              { type: "Invitations" as const, id: "LIST" },
            ]
          : [{ type: "Invitations" as const, id: "LIST" }],
    }),
    getCompanyCandidates: builder.query<
      ApiResponse<GetCompanyCandidatesResponse>,
      { status?: string } | void
    >({
      query: (params) => {
        const status = params && "status" in params ? params.status : undefined;
        return status
          ? `/invitation/candidates?status=${status}`
          : `/invitation/candidates`;
      },
      providesTags: (result) =>
        result?.data?.invitations
          ? [
              ...result.data.invitations.map(({ id }) => ({
                type: "Invitations" as const,
                id,
              })),
              { type: "Invitations" as const, id: "LIST" },
            ]
          : [{ type: "Invitations" as const, id: "LIST" }],
    }),
    deleteInitation: builder.mutation<ApiResponse, number>({
      query: (id) => ({
        url: `/invitation/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "Invitations", id: "LIST" }],
    }),
    updateInitationStatus: builder.mutation<
      ApiResponse<UpdateInvitationStatusResponse>,
      UpdateInvitationPayload
    >({
      query: ({ id, data }) => ({
        url: `/invitation/update-status/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [{ type: "Invitations", id: "LIST" }],
    }),
    getAttemptDetail: builder.query<
      ApiResponse<GetAttemptDetailResponse>,
      { job_unique_id: string; invite_unique_id: string }
    >({
      query: ({ job_unique_id, invite_unique_id }) =>
        `/invitation/attempt-detail/${job_unique_id}/${invite_unique_id}`,
      providesTags: (_result, _error, arg) => [
        {
          type: "Invitations",
          id: `attempt-${arg.job_unique_id}-${arg.invite_unique_id}`,
        },
      ],
    }),
    saveReview: builder.mutation<
      ApiResponse,
      {
        invite_id: string;
        rating: string;
        review: string;
      }
    >({
      query: (data) => ({
        url: `/invitation/save-review`,
        method: "PATCH",
        body: data,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled, getState }) {
        try {
          const { data: response } = await queryFulfilled;
          const state = getState();
          const cacheKeys = Object.keys(state.api.queries);

          cacheKeys.forEach((key) => {
            if (key.startsWith("getAttemptDetail")) {
              const cacheKey = JSON.parse(
                key.split("getAttemptDetail(")[1]?.slice(0, -1) || "{}",
              );
              dispatch(
                invitationApi.util.updateQueryData(
                  "getAttemptDetail",
                  cacheKey,
                  (draft) => {
                    if (draft.data) {
                      draft.data.reviewDetail = response.data ?? null;
                    }
                  },
                ),
              );
            }
          });
        } catch (error) {}
      },
    }),
  }),
});

export const {
  useCreateInvitationMutation,
  useLookupCandidateByEmailQuery,
  useLazyLookupCandidateByEmailQuery,
  useGetInvitationsQuery,
  useGetCompanyCandidatesQuery,
  useDeleteInitationMutation,
  useUpdateInitationStatusMutation,
  useGetAttemptDetailQuery,
  useSaveReviewMutation,
} = invitationApi;
