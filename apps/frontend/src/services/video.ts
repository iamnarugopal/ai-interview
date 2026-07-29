import { ApiResponse } from "@/types/common";
import { baseApi } from "./baseRTK";
import { VideoProps, VideoResponse } from "@/types/video";

export const videoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getVideos: builder.query<ApiResponse<VideoResponse>, void>({
      query: () => "/videos",
    }),
    getVideoById: builder.query<ApiResponse<VideoProps>, number>({
      query: (id) => `/videos/${id}`,
    }),
    uploadVideo: builder.mutation<ApiResponse<VideoProps>, FormData>({
      query: (formData) => ({
        url: "/videos",
        method: "POST",
        body: formData,
      }),
    }),
    deleteVideo: builder.mutation<ApiResponse<VideoProps>, number>({
      query: (id) => ({
        url: `/videos/${id}`,
        method: "DELETE",
      }),
    }),
    updateVideo: builder.mutation<
      ApiResponse<VideoProps>,
      { id: number; data: FormData }
    >({
      query: ({ id, data }) => ({
        url: `/videos/${id}`,
        method: "PATCH",
        body: data,
      }),
    }),
  }),
});

export const {
  useGetVideosQuery,
  useGetVideoByIdQuery,
  useUploadVideoMutation,
  useDeleteVideoMutation,
  useUpdateVideoMutation,
} = videoApi;
