import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getSession } from "next-auth/react";

const AUTH_CACHE_TTL_MS = 30_000;

let cachedAccessToken: string | null = null;
let cachedAccessTokenAt = 0;

const getAccessToken = async () => {
  const now = Date.now();

  if (cachedAccessToken && now - cachedAccessTokenAt < AUTH_CACHE_TTL_MS) {
    return cachedAccessToken;
  }

  const session = await getSession();
  cachedAccessToken = session?.user?.accessToken ?? null;
  cachedAccessTokenAt = now;

  return cachedAccessToken;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_BASEPATH,
    prepareHeaders: async (headers, { arg }) => {
      const accessToken = await getAccessToken();

      if (accessToken) {
        headers.set("Authorization", `Bearer ${accessToken}`);
      }

      const hasUploadFile =
        arg &&
        typeof arg === "object" &&
        "file" in arg &&
        (arg as { file?: unknown }).file instanceof Blob;

      if (arg instanceof FormData || hasUploadFile) {
        headers.delete("Content-Type");
      }

      return headers;
    },
  }),
  tagTypes: ["Jobs", "Invitations"],
  endpoints: () => ({}),
});
