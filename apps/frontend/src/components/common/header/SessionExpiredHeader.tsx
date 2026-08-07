"use client";

import { Button } from "@/components/ui/button";
import { signOut } from "next-auth/react";

const SessionExpiredHeader = ({
  loginPath = "/company/login",
}: {
  loginPath?: string;
}) => {
  const logout = () => {
    signOut({
      callbackUrl: `${loginPath}?error=SessionExpired`,
    });
  };
  return (
    <div className="flex h-24 w-full items-center justify-center border-b border-white/8 bg-[#0b1218] px-4 text-center">
      <div>
        <p className="mb-1 text-sm font-medium tracking-wide text-slate-200">
          Session expired
        </p>
        <p className="text-sm text-slate-400">
          <Button
            onClick={logout}
            variant="link"
            className="h-auto p-0 text-slate-200 underline-offset-4 hover:text-white"
          >
            Sign in again
          </Button>{" "}
          to continue
        </p>
      </div>
    </div>
  );
};

export default SessionExpiredHeader;
