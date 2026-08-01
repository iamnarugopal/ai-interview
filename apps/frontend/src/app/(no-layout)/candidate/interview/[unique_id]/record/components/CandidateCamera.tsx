"use client";

import React from "react";

import { FaCircle, FaMicrophone } from "react-icons/fa6";

interface CandidateCameraProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;

  isRecording?: boolean;

  micActive?: boolean;

  className?: string;
}

const CandidateCamera = ({
  videoRef,
  isRecording = true,
  micActive = true,
  className,
}: CandidateCameraProps) => {
  return (
    <div
      className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${className ?? ""}`}
    >
      {/* Header */}

      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm font-semibold text-gray-900">Your Camera</span>

        <span className="flex items-center gap-1.5 text-xs font-medium text-green-600">
          <FaCircle className="size-2" />
          Live
        </span>
      </div>

      {/* Camera */}

      <div className="relative aspect-video bg-gray-950">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="size-full object-cover"
          style={{
            transform: "scaleX(-1)",
          }}
        />

        {isRecording && (
          <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
            <span className="size-2 rounded-full bg-red-500 animate-pulse" />
            REC
          </div>
        )}
      </div>

      {/* Footer */}

      <div className="flex items-center gap-2 px-4 py-3 text-xs">
        <FaMicrophone
          className={micActive ? "text-green-600" : "text-red-500"}
        />

        <span className={micActive ? "text-green-600" : "text-red-500"}>
          {micActive ? "Microphone active" : "Microphone muted"}
        </span>
      </div>
    </div>
  );
};

export default React.memo(CandidateCamera);
