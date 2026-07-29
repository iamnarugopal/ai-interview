import { ApiResponse } from "@/types/common";
import { baseApi } from "./baseRTK";
import { ThemeProps } from "@/types/theme";

export const themeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getThemes: builder.query<ApiResponse<ThemeProps[]>, void>({
      query: () => "/themes",
    }),
    getThemeById: builder.query<ApiResponse<ThemeProps>, number>({
      query: (id) => `/themes/${id}`,
    }),
    createTheme: builder.mutation<ApiResponse<ThemeProps>, FormData>({
      query: (data) => ({
        url: "/themes",
        method: "POST",
        body: data,
      }),
    }),
    updateTheme: builder.mutation<ApiResponse<ThemeProps>, { id: number; data: FormData }>({
      query: ({ id, data }) => ({
        url: `/themes/${id}`,
        method: "PATCH",
        body: data,
      }),
    }),
    deleteTheme: builder.mutation<ApiResponse<ThemeProps>, number>({
      query: (id) => ({
        url: `/themes/${id}`,
        method: "DELETE",
      }),
    }),
  }),
});

export const {
  useGetThemesQuery,
  useGetThemeByIdQuery,
  useCreateThemeMutation,
  useUpdateThemeMutation,
  useDeleteThemeMutation,
} = themeApi;
