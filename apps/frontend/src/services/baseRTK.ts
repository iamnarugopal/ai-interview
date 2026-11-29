import {
  BaseQueryFn,
  createApi,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { getSession, signOut } from "next-auth/react";

const AUTH_CACHE_TTL_MS = 30_000;

let cachedAccessToken: string | null = null;
let cachedAccessTokenAt = 0;

export const getAccessToken = async () => {
  const now = Date.now();

  if (cachedAccessToken && now - cachedAccessTokenAt < AUTH_CACHE_TTL_MS) {
    return cachedAccessToken;
  }

  const session = await getSession();
  cachedAccessToken = session?.user?.accessToken ?? null;
  cachedAccessTokenAt = now;

  return cachedAccessToken;
};

const rawBaseQuery = fetchBaseQuery({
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
});

let isSigningOut = false;

// A 401 for a signed-in user means the backend no longer accepts their token
const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status === 401 && !isSigningOut) {
    const session = await getSession();

    if (session?.user && !isSigningOut) {
      isSigningOut = true;
      const loginPath =
        session.user.role === "candidate"
          ? "/candidate/login"
          : "/company/login";

      await signOut({ callbackUrl: `${loginPath}?error=SessionExpired` });
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Jobs", "Invitations"],
  endpoints: () => ({}),
});
