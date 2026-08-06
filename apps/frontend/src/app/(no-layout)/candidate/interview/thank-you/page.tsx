"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";

interface InterviewCompletedProps {
  duration: string;
  totalQuestions: number;
  submittedAt: string;
}

export default function InterviewCompleted({
  duration,
  totalQuestions,
  submittedAt,
}: InterviewCompletedProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
      <div className="w-full max-w-2xl border-0 shadow-xl bg-white rounded-lg">
        <div className="p-5 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="mb-6 rounded-full bg-green-100 p-2 dark:bg-green-950">
              <CheckCircle2 className="size-14 sm:size-18 text-green-600" />
            </div>

            <h1 className="text-3xl font-bold">Interview Completed</h1>

            <p className="mt-4 max-w-xl text-muted-foreground">
              Thank you for completing your interview. Your responses have been
              submitted successfully and our AI has finished processing your
              interview.
            </p>

            <p className="mt-2 max-w-xl text-muted-foreground">
              Your interview report has been shared with the hiring team. If
              you're shortlisted, you'll be contacted regarding the next steps.
            </p>
            <Button asChild size="lg" className="mt-10 w-full sm:w-auto">
              <Link href="/candidate/dashboard">Go to Dashboard</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
