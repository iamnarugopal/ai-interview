"use client";
import React from "react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import InvitationShimmer from "@/components/elements/InvitationShimmer";
import { useGetCandidateInviteJobDetailQuery } from "@/services/candidate";
import {
  ArrowRight,
  BriefcaseBusiness,
  Camera,
  Clock3,
  MapPin,
  Monitor,
  MonitorUp,
  Sparkles,
} from "lucide-react";
import DOMPurify from "dompurify";
import "./style.css";

interface InterviewsProps {
  params: Promise<{ unique_id: string }>;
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

  const themeColor = jobDetail?.data?.jobDetail?.theme?.theme_color;
  const safeHtml = jobDetail?.data?.jobDetail?.description
    ? DOMPurify.sanitize(jobDetail?.data?.jobDetail?.description)
    : "";
  const logoSrc =
    jobDetail?.data?.jobDetail?.theme?.logo || "/images/logo-white.svg";

  return (
    <section className="relative min-h-svh overflow-hidden bg-[#0b1218] py-10 text-[#e8eef2]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,110,140,0.16),transparent_55%)]"
      />

      <div className="relative container">
        {isJobDetailLoading ? (
          <InvitationShimmer />
        ) : (
          <div>
            <div className="mb-8 flex items-center gap-4">
              <Image
                src={logoSrc}
                width={160}
                height={60}
                alt="Company logo"
                className="max-h-14 w-auto object-contain"
              />
            </div>

            <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
              <div>
                <p className="mb-2 text-[11px] font-medium tracking-[0.2em] text-slate-400 uppercase">
                  {jobDetail?.data?.jobDetail?.company?.organization_name}
                </p>

                <h1 className="mb-4 text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
                  {jobDetail?.data?.jobDetail?.title}
                </h1>

                <div className="mb-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-400">
                  {jobDetail?.data?.jobDetail?.employment_type && (
                    <div className="flex items-center gap-2">
                      <BriefcaseBusiness className="size-4 text-slate-500" />
                      <span className="capitalize">
                        {jobDetail.data.jobDetail.employment_type.replaceAll(
                          "_",
                          " ",
                        )}
                      </span>
                    </div>
                  )}

                  {jobDetail?.data?.jobDetail?.work_mode && (
                    <div className="flex items-center gap-2">
                      <Monitor className="size-4 text-slate-500" />
                      <span className="capitalize">
                        {jobDetail.data.jobDetail.work_mode.replaceAll("_", " ")}
                      </span>
                    </div>
                  )}

                  {jobDetail?.data?.jobDetail?.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="size-4 text-slate-500" />
                      <span>{jobDetail.data.jobDetail.location}</span>
                    </div>
                  )}
                </div>

                {jobDetail?.data?.jobDetail?.description && (
                  <div className="mb-8 rounded-xl border border-white/8 bg-[#111a22]/80 p-5">
                    <h3 className="mb-3 text-sm font-semibold tracking-wide text-slate-200">
                      About this role
                    </h3>
                    <div
                      className="browser-defaults prose prose-invert max-w-none text-sm leading-relaxed text-slate-400"
                      dangerouslySetInnerHTML={{
                        __html: safeHtml,
                      }}
                    />
                  </div>
                )}

                <div className="rounded-xl border border-white/8 bg-[#111a22]/80 p-5">
                  <h3 className="mb-4 text-sm font-semibold tracking-wide text-slate-200">
                    Before you start
                  </h3>

                  <div className="space-y-4 text-sm text-slate-400">
                    <div className="flex gap-3">
                      <Sparkles className="mt-0.5 size-4 shrink-0 text-slate-500" />
                      <p>
                        Questions are generated by AI and may adapt based on
                        your responses.
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <Camera className="mt-0.5 size-4 shrink-0 text-slate-500" />
                      <p>
                        Camera and microphone access are required during the
                        interview.
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <MonitorUp className="mt-0.5 size-4 shrink-0 text-slate-500" />
                      <p>
                        You may be asked to share your screen during the
                        interview.
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <Clock3 className="mt-0.5 size-4 shrink-0 text-slate-500" />
                      <p>
                        You&apos;ll have up to{" "}
                        {jobDetail?.data?.jobDetail?.candidate_max_ans_time ??
                          120}{" "}
                        seconds to answer each question.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="rounded-xl border border-white/8 bg-[#111a22] p-6">
                  <h3 className="mb-5 text-sm font-semibold tracking-wide text-slate-100">
                    Interview details
                  </h3>

                  <div>
                    <DetailRow label="Interview type" value="AI Interview" />
                    <DetailRow
                      label="Thinking time"
                      value={`${
                        jobDetail?.data?.jobDetail?.candidate_thinking_time ??
                        30
                      } sec`}
                    />
                    <DetailRow
                      label="Answer time"
                      value={`${
                        jobDetail?.data?.jobDetail?.candidate_max_ans_time ??
                        120
                      } sec`}
                    />
                    <DetailRow
                      label="Retakes"
                      value={jobDetail?.data?.jobDetail?.question_retakes ?? 0}
                    />
                  </div>

                  <Button
                    size="lg"
                    className="mt-6 w-full"
                    asChild
                    style={
                      themeColor ? { backgroundColor: themeColor } : undefined
                    }
                  >
                    <Link
                      href={`/candidate/interviews/${unique_id}/device-check`}
                    >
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
        )}
      </div>
    </section>
  );
};

export default Interviews;
