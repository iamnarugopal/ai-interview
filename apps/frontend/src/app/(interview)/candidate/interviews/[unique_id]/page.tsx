"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import InvitationShimmer from "@/components/elements/InvitationShimmer";
import InterviewJobHeader, {
  getInterviewCompanyName,
} from "@/components/templates/frontend/interview/InterviewJobHeader";
import NotFound from "@/components/ui/not-found";
import { useGetCandidateInviteJobDetailQuery } from "@/services/candidate";
import { ArrowRight } from "lucide-react";
import DOMPurify from "dompurify";
import "./style.css";

interface InterviewsProps {
  params: Promise<{ unique_id: string }>;
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const DetailRow = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between gap-4 border-b border-white/6 py-3 last:border-b-0">
    <span className="text-sm text-slate-500">{label}</span>
    <span className="text-sm font-medium text-slate-100">{value}</span>
  </div>
);

const Interviews: React.FC<InterviewsProps> = ({ params }) => {
  const resolvedParams = React.use(params);
  const unique_id = resolvedParams?.unique_id;

  const { data: jobDetail, isLoading: isJobDetailLoading } =
    useGetCandidateInviteJobDetailQuery(Number(unique_id));

  const job = jobDetail?.data?.jobDetail;
  const invite = jobDetail?.data?.invitationDetail;
  const themeColor = job?.theme?.theme_color;
  const companyName = getInterviewCompanyName(job);

  const safeHtml = job?.description
    ? DOMPurify.sanitize(job.description)
    : "";
  const hasDescription = Boolean(
    safeHtml.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim(),
  );

  if (isJobDetailLoading) {
    return (
      <section className="relative min-h-svh overflow-hidden bg-[#0b1218] py-10 text-[#e8eef2]">
        <div className="relative container">
          <InvitationShimmer />
        </div>
      </section>
    );
  }

  return (
    <section className="relative min-h-svh overflow-hidden bg-[#0b1218] text-[#e8eef2]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,110,140,0.16),transparent_55%)]"
      />

      <InterviewJobHeader
        job={job}
        expiryDate={invite?.expiry_date}
        backHref="/candidate/dashboard"
      />

      <div className="relative container py-10">
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="rounded-xl border border-white/8 bg-[#111a22]/80 p-5">
              <h3 className="mb-3 text-sm font-semibold tracking-wide text-slate-200">
                About this role
              </h3>
              {hasDescription ? (
                <div
                  className="browser-defaults prose prose-invert max-w-none text-sm leading-relaxed text-slate-400"
                  dangerouslySetInnerHTML={{
                    __html: safeHtml,
                  }}
                />
              ) : (
                <NotFound title="No job description found" />
              )}
            </div>
          </div>

          <div>
            <div className="rounded-xl border border-white/8 bg-[#111a22] p-6">
              <h3 className="mb-5 text-sm font-semibold tracking-wide text-slate-100">
                Interview details
              </h3>

              <div>
                <DetailRow label="Interview type" value="AI Interview" />
                {companyName && (
                  <DetailRow label="Company" value={companyName} />
                )}
                {invite?.expiry_date && (
                  <DetailRow
                    label="Expires"
                    value={formatDate(invite.expiry_date)}
                  />
                )}
              </div>

              <Button
                size="lg"
                className="mt-6 w-full"
                asChild
                style={
                  themeColor ? { backgroundColor: themeColor } : undefined
                }
              >
                <Link href={`/candidate/interviews/${unique_id}/device-check`}>
                  Continue to device check
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>

              <p className="mt-4 text-center text-xs leading-5 text-slate-500">
                By continuing, you agree to our{" "}
                <Link
                  href={`${process.env.NEXT_PUBLIC_WEBSITE_URL}/terms`}
                  target="_blank"
                  className="font-medium text-slate-300 hover:underline"
                >
                  Terms & Conditions
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Interviews;
