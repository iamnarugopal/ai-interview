"use client";

import { Button } from "@/components/ui/button";

import { FaBriefcase, FaBuilding, FaPhoneSlash } from "react-icons/fa6";

interface Props {
  jobTitle: string;

  companyName: string;

  onEndInterview?: () => void;
}

const InterviewHeader = ({ jobTitle, companyName, onEndInterview }: Props) => {
  return (
    <header className="border-b bg-white">
      <div className="container flex min-h-16 items-center justify-between gap-5 py-3">
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-gray-950">
            {jobTitle}
          </h1>

          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
            {!!companyName && (
              <span className="flex items-center gap-1.5">
                <FaBuilding />

                {companyName}
              </span>
            )}

            <span className="flex items-center gap-1.5">
              <FaBriefcase />
              AI Interview
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="destructive"
          className="rounded-full"
          onClick={onEndInterview}
        >
          <FaPhoneSlash />
          End Interview
        </Button>
      </div>
    </header>
  );
};

export default InterviewHeader;
