"use client";

import React from "react";
import { FaSpinner, FaVolumeHigh } from "react-icons/fa6";

interface AIInterviewerProps {
  isLoading: boolean;
  isSpeaking: boolean;
  canAnswer: boolean;
  isOutro?: boolean;
}

const AIInterviewer = ({
  isLoading,
  isSpeaking,
  canAnswer,
  isOutro = false,
}: AIInterviewerProps) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-white/8 bg-white/3 p-6 text-center">
      <div className="relative mb-5 flex size-20 items-center justify-center">
        {isSpeaking && (
          <span className="absolute size-20 animate-ping rounded-full bg-white/8" />
        )}
        <span className="absolute size-16 rounded-full border border-white/10 bg-white/5" />
        <div className="relative z-10 flex size-14 items-center justify-center rounded-full border border-white/15 bg-[#15202a] text-xl text-slate-200">
          {isLoading ? (
            <FaSpinner className="animate-spin" />
          ) : (
            <FaVolumeHigh />
          )}
        </div>
      </div>

      <h3 className="text-sm font-semibold text-slate-100">AI Interviewer</h3>

      <p className="mt-1 text-xs text-slate-500">
        {isOutro
          ? isSpeaking
            ? "Closing message"
            : "Wrapping up..."
          : isLoading
            ? "Preparing question..."
            : isSpeaking
              ? "AI is speaking"
              : canAnswer
                ? "Waiting for your answer"
                : "Preparing..."}
      </p>

      {isSpeaking && (
        <>
          <div className="mt-5 flex h-8 items-center justify-center gap-1">
            {Array.from({ length: 8 }).map((_, index) => (
              <span
                key={index}
                className={`w-1 animate-pulse rounded-full bg-slate-400 ${
                  ["h-2", "h-5", "h-3", "h-7", "h-4", "h-6", "h-3", "h-5"][
                    index
                  ]
                }`}
              />
            ))}
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs font-medium text-slate-300">
            <FaVolumeHigh />
            Speaking...
          </div>
        </>
      )}
    </div>
  );
};

export default React.memo(AIInterviewer);
