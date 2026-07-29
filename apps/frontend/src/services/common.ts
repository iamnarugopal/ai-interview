import { ApiResponse, Country, SelectDataProps } from "@/types/common";
import { baseApi } from "./baseRTK";

export const commonApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCountries: builder.query<SelectDataProps[], void>({
      query: () => "/countries",
      keepUnusedDataFor: Infinity,
      transformResponse: (response: ApiResponse<Country[]>) => {
        return (response?.data ?? []).map((country) => ({
          label: `${country.name} +${country.dial}`,
          value: country.id,
        }));
      },
    }),
    getCountryById: builder.query<ApiResponse<Country>, number>({
      query: (id) => `/countries/${id}`,
      keepUnusedDataFor: Infinity,
    }),
  }),
});

export const { useGetCountriesQuery, useGetCountryByIdQuery } = commonApi;
