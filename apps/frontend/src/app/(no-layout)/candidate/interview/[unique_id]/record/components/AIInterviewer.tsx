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
    <div className="flex flex-col items-center justify-center rounded-2xl border bg-gray-50 p-6 text-center">
      {/* Avatar */}

      <div className="relative mb-5 flex size-20 items-center justify-center">
        {isSpeaking && (
          <span className="absolute size-20 animate-ping rounded-full bg-primary/10" />
        )}

        <span className="absolute size-16 rounded-full bg-primary/10" />

        <div className="relative z-10 flex size-14 items-center justify-center rounded-full bg-primary text-xl text-white shadow-sm">
          {isLoading ? (
            <FaSpinner className="animate-spin" />
          ) : (
            <FaVolumeHigh />
          )}
        </div>
      </div>

      {/* Title */}

      <h3 className="text-sm font-semibold text-gray-900">AI Interviewer</h3>

      {/* Status */}

      <p className="mt-1 text-xs text-gray-500">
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

      {/* Wave */}

      {isSpeaking && (
        <>
          <div className="mt-5 flex h-8 items-center justify-center gap-1">
            {Array.from({ length: 8 }).map((_, index) => (
              <span
                key={index}
                className={`w-1 animate-pulse rounded-full bg-primary ${
                  ["h-2", "h-5", "h-3", "h-7", "h-4", "h-6", "h-3", "h-5"][
                    index
                  ]
                }`}
              />
            ))}
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs font-medium text-primary">
            <FaVolumeHigh />
            Speaking...
          </div>
        </>
      )}
    </div>
  );
};

export default React.memo(AIInterviewer);
