"use client";

import React from "react";

import { FaClock } from "react-icons/fa6";

interface Props {
  elapsed: string;
}

const InterviewTimer = ({ elapsed }: Props) => {
  return (
    <div className="rounded-2xl border bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">Interview time</p>

          <p className="mt-1 text-xs text-gray-500">Time elapsed</p>
        </div>

        <div className="flex size-9 items-center justify-center rounded-full bg-gray-100">
          <FaClock className="text-sm text-gray-500" />
        </div>
      </div>

      <div className="my-5">
        <span className="font-mono text-4xl font-semibold tracking-tight text-gray-950">
          {elapsed}
        </span>
      </div>
    </div>
  );
};

export default React.memo(InterviewTimer);
