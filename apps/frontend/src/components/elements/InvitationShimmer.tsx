import React from "react";

const InvitationShimmer = () => {
  return (
    <div className="">
      <div className="mb-10">
        <div className="bg-slate-300 w-60 h-12 rounded-md animate-pulse"></div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="bg-slate-300 aspect-video w-full rounded-2xl animate-pulse"></div>
        <div className="">
          <div className="bg-slate-300 w-48 h-7 rounded-md mb-5 animate-pulse"></div>
          <div className="bg-slate-300 w-full h-10 rounded-md mb-2 animate-pulse"></div>
          <div className="bg-slate-300 w-full h-10 rounded-md mb-6 animate-pulse"></div> 
          <div className="mb-4">
            <div className="bg-slate-300 w-40 h-12 rounded-full mb-5 animate-pulse"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvitationShimmer;
