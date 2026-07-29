import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const nonLoggedInUrls = ["/login"];

export async function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const path = request.nextUrl.pathname;
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // Check if token is expired (only if accessTokenExpires is set and has passed)
  const isExpired =
    token?.accessTokenExpires ? Date.now() > (token.accessTokenExpires as number) : false;

  // User is logged in if token exists and is not expired
  const isLoggedIn = !!token && !isExpired;

  const isLoginPage = nonLoggedInUrls.includes(path);

  if (
    path.startsWith("/_next/") ||
    path.startsWith("/static/") ||
    path.includes(".")
  ) {
    return NextResponse.next();
  }

  // Only redirect if token actually exists and is expired
  if (token && isExpired && !isLoginPage) {
    const res = NextResponse.redirect(new URL("/login", request.url));

    res.cookies.set("next-auth.session-token", "", { maxAge: 0, path: "/" });
    res.cookies.set("__Secure-next-auth.session-token", "", { maxAge: 0, path: "/" });
    res.cookies.set("next-auth.callback-url", "", { maxAge: 0, path: "/" });
    res.cookies.set("next-auth.csrf-token", "", { maxAge: 0, path: "/" });

    return res;
  }

  if (path.startsWith("/company") && !isLoggedIn) {
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (isLoginPage) {
    // Always redirect logged-in users to dashboard, regardless of error params
    if (isLoggedIn) {
      url.pathname = "/company/dashboard";
      url.search = "";
      return NextResponse.redirect(url);
    }

    // Clear expired cookies on login page so they don't interfere with new login
    const res = NextResponse.next();
    if (token && isExpired) {
      // Delete cookies with max-age 0
      res.cookies.set("next-auth.session-token", "", { maxAge: 0, path: "/" });
      res.cookies.set("__Secure-next-auth.session-token", "", { maxAge: 0, path: "/" });
      res.cookies.set("next-auth.callback-url", "", { maxAge: 0, path: "/" });
      res.cookies.set("next-auth.csrf-token", "", { maxAge: 0, path: "/" });
    }
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/company/:path*"],
};
