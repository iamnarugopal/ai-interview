import { baseApi } from "./baseRTK";
import { ApiResponse } from "@/types/common";
import {
  CreateInterviewSessionResponse,
  SubmitAnswerResponse,
  SttTokenResponse,
  MediaChunkResponse,
  SubmitAnswerPayload,
} from "@/types/candidate-interview";

export const candidateInterviewApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createInterviewSession: builder.mutation<
      ApiResponse<CreateInterviewSessionResponse>,
      string
    >({
      query: (inviteId) => ({
        url: `/candidate/interview/${inviteId}/start`,
        method: "POST",
      }),
    }),

    getQuestionAudio: builder.mutation<
      string,
      {
        sessionUniqueId: string;
        questionUniqueId: string;
      }
    >({
      query: ({ sessionUniqueId, questionUniqueId }) => ({
        url: `/candidate/interview/session/${sessionUniqueId}/question/${questionUniqueId}/audio`,
        method: "GET",

        responseHandler: async (response) => {
          if (!response.ok) {
            throw new Error("Unable to load question audio");
          }

          const blob = await response.blob();

          return URL.createObjectURL(blob);
        },
      }),
    }),
    getSttToken: builder.mutation<ApiResponse<SttTokenResponse>, string>({
      query: (sessionUniqueId) => ({
        url: `/candidate/interview/session/${sessionUniqueId}/stt-token`,
        method: "GET",
      }),
    }),
    submitAnswer: builder.mutation<
      ApiResponse<SubmitAnswerResponse>,
      {
        sessionUniqueId: string;
        body: SubmitAnswerPayload;
      }
    >({
      query: ({ sessionUniqueId, body }) => ({
        url: `/candidate/interview/session/${sessionUniqueId}/answer`,
        method: "POST",
        body,
      }),
    }),
    completeInterview: builder.mutation<
      ApiResponse<boolean>,
      { sessionUniqueId: string }
    >({
      query: ({ sessionUniqueId }) => ({
        url: `/candidate/interview/${sessionUniqueId}/complete`,
        method: "POST",
      }),
    }),
    uploadMediaChunk: builder.mutation<
      ApiResponse<MediaChunkResponse>,
      {
        sessionUniqueId: string;
        file: File | Blob;
        mediaType: "camera" | "screen";
        chunkIndex: number;
        durationSeconds: number;
        startedAt: string;
      }
    >({
      query: ({
        sessionUniqueId,
        file,
        mediaType,
        chunkIndex,
        durationSeconds,
        startedAt,
      }) => {
        const formData = new FormData();

        formData.append("mediaType", mediaType);
        formData.append("chunkIndex", String(chunkIndex));
        formData.append("duration", String(durationSeconds));
        formData.append("startedAt", startedAt);

        formData.append(
          "file",
          file,
          `${mediaType}_chunk_${String(chunkIndex).padStart(5, "0")}.webm`,
        );

        return {
          url: `/candidate/interview/session/${sessionUniqueId}/media/chunk`,
          method: "POST",
          body: formData,
        };
      },

      transformResponse: (response: ApiResponse<MediaChunkResponse>) =>
        response,
    }),
  }),
});

export const {
  useCreateInterviewSessionMutation,
  useGetQuestionAudioMutation,
  useGetSttTokenMutation,
  useSubmitAnswerMutation,
  useCompleteInterviewMutation,
  useUploadMediaChunkMutation,
} = candidateInterviewApi;
