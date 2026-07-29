import { authOptions } from "@/lib/auth";
import { getServerSession } from "next-auth";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASEPATH || "http://localhost:5000/api";

interface FetchOptions extends RequestInit {
  auth?: boolean;
}

interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  success: boolean;
  status: number;
}

export async function serverApi<T>(
  endpoint: string,
  options: FetchOptions = {},
): Promise<ApiResponse<T>> {
  const { auth = false, headers = {}, ...rest } = options;

  const requestHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string>),
  };

  if (auth) {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return {
        data: null,
        error: "Unauthorized",
        success: false,
        status: 401,
      };
    }
    const token = session?.user?.accessToken;
    const expiry = session?.user?.accessTokenExpires;
    if (expiry && Date.now() > expiry) {
      return {
        data: null,
        error: "Token expired",
        success: false,
        status: 401,
      };
    }
    if (token) {
      requestHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      cache: "no-store",
      ...rest,
      headers: requestHeaders,
    });

    const data = await res.json();

    if (res.status === 401) {
      return {
        data: null,
        error: "Unauthorized - session expired",
        success: false,
        status: 401,
      };
    }

    if (!res.ok || !data?.success) {
      return {
        data: null,
        error: data?.message || "Something went wrong",
        success: false,
        status: res.status,
      };
    }

    return {
      data: data.data ?? data,
      error: null,
      success: true,
      status: res.status,
    };
  } catch (err) {
    return {
      data: null,
      error: "Network error or server unreachable",
      success: false,
      status: 500,
    };
  }
}

// public route
// const { data, error } = await serverApi("/themes");

// // protected route — auto attaches Bearer token
// const { data, error } = await serverApi("/user/profile", { auth: true });

// // POST
// const { data, error } = await serverApi("/some-endpoint", {
//   method: "POST",
//   auth: true,
//   body: JSON.stringify(payload),
// });
