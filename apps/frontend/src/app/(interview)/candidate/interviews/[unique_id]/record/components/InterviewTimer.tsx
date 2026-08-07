"use client";

import React from "react";
import { FaClock } from "react-icons/fa6";

interface Props {
  elapsed: string;
}

const InterviewTimer = ({ elapsed }: Props) => {
  return (
    <div className="rounded-xl border border-white/8 bg-[#111a22] p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-100">Interview time</p>
          <p className="mt-1 text-xs text-slate-500">Time elapsed</p>
        </div>

        <div className="flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/5">
          <FaClock className="text-sm text-slate-400" />
        </div>
      </div>

      <div className="my-5">
        <span className="font-mono text-4xl font-light tracking-tight text-slate-50 tabular-nums">
          {elapsed}
        </span>
      </div>
    </div>
  );
};

export default React.memo(InterviewTimer);
