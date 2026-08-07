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
      className={`overflow-hidden rounded-xl border border-white/8 bg-[#111a22] ${className ?? ""}`}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm font-semibold text-slate-100">Your camera</span>
        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
          <FaCircle className="size-2" />
          Live
        </span>
      </div>

      <div className="relative aspect-video bg-black">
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
          <div className="absolute top-3 left-3 flex items-center gap-2 rounded-full border border-white/15 bg-black/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
            <span className="size-2 animate-pulse rounded-full bg-destructive" />
            REC
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 px-4 py-3 text-xs">
        <FaMicrophone
          className={micActive ? "text-slate-300" : "text-destructive"}
        />
        <span className={micActive ? "text-slate-400" : "text-destructive"}>
          {micActive ? "Microphone active" : "Microphone muted"}
        </span>
      </div>
    </div>
  );
};

export default React.memo(CandidateCamera);
