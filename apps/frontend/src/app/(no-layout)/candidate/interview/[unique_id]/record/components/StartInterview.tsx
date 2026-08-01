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
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="container flex min-h-16 items-center">
          <div>
            <h1 className="text-base font-semibold text-gray-950">
              {jobTitle}
            </h1>

            {!!companyName && (
              <p className="mt-1 text-xs text-gray-500">{companyName}</p>
            )}
          </div>
        </div>
      </header>

      <main className="container grid min-h-[calc(100vh-65px)] place-items-center py-10">
        <div className="w-full max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
          {/* Icon */}

          <div
            className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/10 text-2xl text-primary"
            style={
              themeColor
                ? {
                    color: themeColor,
                    backgroundColor: `${themeColor}15`,
                  }
                : undefined
            }
          >
            <FaMicrophone />
          </div>

          {/* Heading */}

          <h1 className="mt-6 text-2xl font-semibold text-gray-950">
            Ready to start your interview?
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500">
            Your camera and microphone will remain active during the interview.
          </p>

          {/* Instructions */}

          <div className="mt-6 rounded-xl bg-gray-50 p-4 text-left">
            <p className="text-sm font-medium text-gray-800">
              During your interview:
            </p>

            <ul className="mt-3 space-y-2 text-sm text-gray-500">
              <li>• Listen carefully while the AI asks each question.</li>

              <li>
                • The Answer Now button becomes available after the AI finishes
                speaking.
              </li>

              <li>• Keep your camera and microphone enabled.</li>

              <li>• Questions may adapt based on your answers.</li>
            </ul>
          </div>

          {/* Start */}

          <Button
            type="button"
            size="lg"
            disabled={loading}
            onClick={onStart}
            className="mt-7 w-full rounded-full"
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
                Starting Interview...
              </>
            ) : (
              <>
                <FaMicrophone />
                Start Interview
              </>
            )}
          </Button>

          {error && (
            <p className="mt-4 text-sm text-red-500">
              Unable to start the interview. Please try again.
            </p>
          )}
        </div>
      </main>
    </div>
  );
};

export default React.memo(StartInterview);
