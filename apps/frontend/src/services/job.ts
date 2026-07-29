import { baseApi } from "./baseRTK";
import { ApiResponse } from "@/types/common";
import {
  CreateJobPayload,
  CreateJobResponse,
  JobProps,
  JobResponse,
  UploadJobPayload,
} from "@/types/job";

export const jobApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getJobs: builder.query<
      ApiResponse<JobResponse>,
      { status?: string; search?: string } | void
    >({
      query: (arg) => {
        if (!arg) return "/jobs";
        const params = new URLSearchParams();
        if (arg.status) params.append("status", arg.status);
        if (arg.search) params.append("search", arg.search);
        const queryString = params.toString();
        return `/jobs${queryString ? `?${queryString}` : ""}`;
      },
      providesTags: (result) =>
        result?.data?.jobs
          ? [
              ...result.data.jobs.map(({ job: { id } }) => ({
                type: "Jobs" as const,
                id,
              })),
              { type: "Jobs" as const, id: "LIST" },
            ]
          : [{ type: "Jobs" as const, id: "LIST" }],
    }),
    getJobById: builder.query<ApiResponse<JobProps>, string>({
      query: (uniqueId) => `/jobs/${uniqueId}`,
      keepUnusedDataFor: 0,
    }),
    createJob: builder.mutation<
      ApiResponse<CreateJobResponse>,
      CreateJobPayload
    >({
      query: (data) => ({
        url: "/jobs",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Jobs", id: "LIST" }],
    }),
    updateJob: builder.mutation<
      ApiResponse<JobProps>,
      { id: string; data: UploadJobPayload }
    >({
      query: ({ id, data }) => ({
        url: `/jobs/${id}`,
        method: "PATCH",
        body: data,
      }),
    }),
    updateJobStatus: builder.mutation<ApiResponse<JobProps>, string>({
      query: (id) => ({
        url: `/jobs/${id}/toggle-status`,
        method: "PATCH",
      }),
      invalidatesTags: [{ type: "Jobs", id: "LIST" }],
    }),
    deleteJobQuestion: builder.mutation<ApiResponse<JobProps>, string>({
      query: (id) => ({
        url: `/jobs/question/${id}`,
        method: "DELETE",
      }),
    }),
  }),
});

export const {
  useGetJobsQuery,
  useGetJobByIdQuery,
  useCreateJobMutation,
  useUpdateJobMutation,
  useUpdateJobStatusMutation,
  useDeleteJobQuestionMutation,
} = jobApi;
