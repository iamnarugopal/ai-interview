import { Button } from "@/components/ui/button";
import { signOut } from "next-auth/react";

const SessionExpiredHeader = () => {
  const logout = () => {
    signOut({
      callbackUrl: "/login",
    });
  };
  return (
    <div className="w-full rounded-md h-25 p-4 flex justify-center items-center text-center">
      <div>
        <div className="text-2xl text-destructive mb-1">
          ⚠️Token Expired Login Again
        </div>
        <div>
          <Button onClick={logout} variant={"link"} className="p-0">
            Click here
          </Button>{" "}
          to login
        </div>
      </div>
    </div>
  );
};

export default SessionExpiredHeader;
