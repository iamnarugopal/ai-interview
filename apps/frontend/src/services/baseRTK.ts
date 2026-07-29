import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getSession } from "next-auth/react";

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_BASEPATH,
    prepareHeaders: async (headers, { arg }) => {
      const session = await getSession();

      if (session?.user?.accessToken) {
        headers.set("Authorization", `Bearer ${session.user.accessToken}`);
      }

      if (arg instanceof FormData) {
        headers.delete("Content-Type");
      }

      return headers;
    },
  }),
  tagTypes: ["Jobs", "Invitations"],
  endpoints: () => ({}),
});
