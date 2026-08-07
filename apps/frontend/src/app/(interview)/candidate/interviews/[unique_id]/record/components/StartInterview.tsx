"use client";

import React from "react";
import { FaMicrophone, FaSpinner } from "react-icons/fa6";
import { Button } from "@/components/ui/button";

interface StartInterviewProps {
  jobTitle: string;
  companyName: string;
  themeColor?: string;
  loading: boolean;
  error?: boolean;
  onStart: () => void;
}

const StartInterview = ({
  jobTitle,
  companyName,
  themeColor,
  loading,
  error,
  onStart,
}: StartInterviewProps) => {
  return (
    <div className="min-h-svh bg-[#0b1218] text-[#e8eef2]">
      <header className="border-b border-white/8 bg-[#0b1218]/95 backdrop-blur-md">
        <div className="container flex min-h-16 items-center">
          <div>
            <h1 className="text-base font-semibold text-slate-50">{jobTitle}</h1>
            {!!companyName && (
              <p className="mt-1 text-xs text-slate-500">{companyName}</p>
            )}
          </div>
        </div>
      </header>

      <main className="container grid min-h-[calc(100svh-65px)] place-items-center py-10">
        <div className="w-full max-w-lg rounded-xl border border-white/8 bg-[#111a22] p-8 text-center">
          <div
            className="mx-auto flex size-16 items-center justify-center rounded-full border border-white/10 bg-white/5 text-2xl text-slate-200"
            style={
              themeColor
                ? {
                    color: themeColor,
                    backgroundColor: `${themeColor}18`,
                    borderColor: `${themeColor}40`,
                  }
                : undefined
            }
          >
            <FaMicrophone />
          </div>

          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-50">
            Ready to start your interview?
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">
            Your camera and microphone will remain active during the interview.
          </p>

          <div className="mt-6 rounded-xl border border-white/8 bg-white/3 p-4 text-left">
            <p className="text-sm font-medium text-slate-200">
              During your interview:
            </p>

            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>• Listen carefully while the AI asks each question.</li>
              <li>
                • The Answer Now button becomes available after the AI finishes
                speaking.
              </li>
              <li>• Keep your camera and microphone enabled.</li>
              <li>• Questions may adapt based on your answers.</li>
            </ul>
          </div>

          <Button
            type="button"
            size="lg"
            disabled={loading}
            onClick={onStart}
            className="mt-7 w-full"
            style={
              themeColor
                ? {
                    backgroundColor: themeColor,
                  }
                : undefined
            }
          >
            {loading ? (
              <>
                <FaSpinner className="animate-spin" />
                Starting interview...
              </>
            ) : (
              <>
                <FaMicrophone />
                Start interview
              </>
            )}
          </Button>

          {error && (
            <p className="mt-4 text-sm text-destructive">
              Unable to start the interview. Please try again.
            </p>
          )}
        </div>
      </main>
    </div>
  );
};

export default React.memo(StartInterview);
