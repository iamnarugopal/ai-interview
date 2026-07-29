"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect, useRef } from "react";

export default function AuthCheckProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const hasSignedOut = useRef(false);

  useEffect(() => {
    if (status === "loading" || !session?.user) return;

    // Only sign out once if token is actually expired
    if (
      !hasSignedOut.current &&
      session.user.accessTokenExpires &&
      Date.now() > session.user.accessTokenExpires
    ) {
      hasSignedOut.current = true;
      signOut({
        callbackUrl: "/login?error=SessionExpired",
      });
    }
  }, [session?.user?.accessTokenExpires, status]);

  return children;
}
