import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const publicCompanyRoutes = [
  "/company/login",
  "/company/signup",
  "/company/forgot-password",
  "/company/reset-password",
  "/company/verify-email",
];

const publicCandidateRoutes = [
  "/candidate/login",
  "/candidate/signup",
  "/candidate/forgot-password",
  "/candidate/reset-password",
  "/candidate/verify-email",
];

export async function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const path = request.nextUrl.pathname;

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // Check if token is expired (only if accessTokenExpires is set and has passed)
  const isExpired = token?.accessTokenExpires
    ? Date.now() > (token.accessTokenExpires as number)
    : false;

  // User is logged in if token exists and is not expired
  const isLoggedIn = !!token && !isExpired;

  const isPublicAuthRoute =
    publicCompanyRoutes.includes(path) ||
    publicCandidateRoutes.includes(path);
  const isLoginPage =
    path === "/company/login" || path === "/candidate/login";

  if (
    path.startsWith("/_next/") ||
    path.startsWith("/static/") ||
    path.includes(".")
  ) {
    return NextResponse.next();
  }

  // Only redirect if token actually exists and is expired
  if (token && isExpired && !isLoginPage) {
    const loginPath =
      token.role === "candidate" ? "/candidate/login" : "/company/login";

    const res = NextResponse.redirect(new URL(loginPath, request.url));

    res.cookies.set("next-auth.session-token", "", { maxAge: 0, path: "/" });
    res.cookies.set("__Secure-next-auth.session-token", "", {
      maxAge: 0,
      path: "/",
    });
    res.cookies.set("next-auth.callback-url", "", { maxAge: 0, path: "/" });
    res.cookies.set("next-auth.csrf-token", "", { maxAge: 0, path: "/" });

    return res;
  }

  // Logged-in users should not see landing or auth pages
  if (isLoggedIn && (path === "/" || isPublicAuthRoute)) {
    url.pathname =
      token.role === "candidate"
        ? "/candidate/dashboard"
        : "/company/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (path.startsWith("/company")) {
    const isPublicCompanyRoute = publicCompanyRoutes.includes(path);

    if (
      !isPublicCompanyRoute &&
      (!isLoggedIn || token?.role !== "company")
    ) {
      url.pathname = "/company/login";
      return NextResponse.redirect(url);
    }
  }

  if (path.startsWith("/candidate")) {
    const isPublicCandidateRoute = publicCandidateRoutes.includes(path);

    if (
      !isPublicCandidateRoute &&
      (!isLoggedIn || token?.role !== "candidate")
    ) {
      url.pathname = "/candidate/login";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/company/:path*", "/candidate/:path*"],
};
