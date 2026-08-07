import React from "react";

const InvitationShimmer = () => {
  return (
    <div>
      <div className="mb-10">
        <div className="h-12 w-60 animate-pulse rounded-md bg-white/8" />
      </div>
      <div className="grid gap-5 md:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="h-4 w-40 animate-pulse rounded-sm bg-white/8" />
          <div className="h-10 w-3/4 animate-pulse rounded-sm bg-white/8" />
          <div className="h-40 w-full animate-pulse rounded-xl bg-white/8" />
          <div className="h-48 w-full animate-pulse rounded-xl bg-white/8" />
        </div>
        <div className="h-80 w-full animate-pulse rounded-xl bg-white/8" />
      </div>
    </div>
  );
};

export default InvitationShimmer;
