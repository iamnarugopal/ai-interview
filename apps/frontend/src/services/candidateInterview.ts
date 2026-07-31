import { baseApi } from "./baseRTK";
import { ApiResponse } from "@/types/common";
import {
  CreateInterviewSessionResponse,
  SubmitAnswerPayload,
  SubmitAnswerResponse,
  SttTokenResponse,
  MediaChunkResponse,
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

    // ------------------------------------------------
    // Question Audio (TTS)
    // ------------------------------------------------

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

    // ------------------------------------------------
    // ElevenLabs Realtime STT Token
    // ------------------------------------------------

    getSttToken: builder.mutation<ApiResponse<SttTokenResponse>, string>({
      query: (sessionUniqueId) => ({
        url: `/candidate/interview/session/${sessionUniqueId}/stt-token`,
        method: "GET",
      }),
    }),

    // ------------------------------------------------
    // Submit Candidate Answer
    // ------------------------------------------------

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

    // ------------------------------------------------
    // Upload Camera / Screen Recording Chunk
    // ------------------------------------------------

    uploadMediaChunk: builder.mutation<
      ApiResponse<MediaChunkResponse>,
      {
        sessionUniqueId: string;
        file: Blob;
        mediaType: "camera" | "screen";
        chunkIndex: number;
        duration: number;
        startedAt: string;
      }
    >({
      query: ({
        sessionUniqueId,
        file,
        mediaType,
        chunkIndex,
        duration,
        startedAt,
      }) => {
        const formData = new FormData();

        // Put fields first.
        formData.append("mediaType", mediaType);
        formData.append("chunkIndex", String(chunkIndex));
        formData.append("duration", String(duration));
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
    }),
  }),
});

export const {
  useCreateInterviewSessionMutation,
  useGetQuestionAudioMutation,
  useGetSttTokenMutation,
  useSubmitAnswerMutation,
  useUploadMediaChunkMutation,
} = candidateInterviewApi;
