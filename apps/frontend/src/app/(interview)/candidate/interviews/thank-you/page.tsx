"use client";

import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function InterviewCompleted() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-[#0b1218] px-4 text-[#e8eef2]">
      <div className="w-full max-w-xl rounded-xl border border-white/8 bg-[#111a22] p-6 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="mb-6 flex size-16 items-center justify-center rounded-full border border-white/10 bg-white/5">
            <CheckCircle2 className="size-8 text-slate-200" strokeWidth={1.5} />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
            Interview completed
          </h1>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            Thank you for completing your interview. Your responses have been
            submitted successfully.
          </p>

          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Your interview report has been shared with the hiring team. If
            you&apos;re shortlisted, you&apos;ll be contacted regarding next
            steps.
          </p>

          <Button asChild size="lg" className="mt-8 w-full sm:w-auto">
            <Link href="/candidate/dashboard">Go to dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
