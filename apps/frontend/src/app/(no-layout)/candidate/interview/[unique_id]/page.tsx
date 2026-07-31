"use client";
import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import InvitationShimmer from "@/components/elements/InvitationShimmer";
import { FaPause, FaPlay } from "react-icons/fa";
import Hls from "hls.js";
import { useRouter } from "next/navigation";
import { useGetCandidateInviteJobDetailQuery } from "@/services/candidate";
import { toast } from "react-toastify";
import { VideoStatus } from "@/types/candidate";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Camera,
  Clock3,
  MapPin,
  Monitor,
  MonitorUp,
  Sparkles,
} from "lucide-react";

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
  <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="text-sm font-medium text-gray-900">{value}</span>
  </div>
);

const Interviews: React.FC<InterviewsProps> = ({ params }) => {
  const resolvedParams = React.use(params);
  const unique_id = resolvedParams?.unique_id;
  const router = useRouter();

  const {
    data: jobDetail,
    isLoading: isJobDetailLoading,
    isError,
    error,
  } = useGetCandidateInviteJobDetailQuery(Number(unique_id));

  const themeColor = jobDetail?.data?.jobDetail?.theme?.theme_color;

  return (
    <section className="bg-gray-50 py-10 lg:py-20 min-h-screen items-center flex">
      <div className="container">
        <div className="rounded-xl bg-white p-5 shadow-xl sm:p-8 lg:p-10">
          {isJobDetailLoading ? (
            <InvitationShimmer />
          ) : (
            <div>
              {/* Company */}
              <div className="mb-8 flex items-center gap-4 border-b pb-6">
                {jobDetail?.data?.jobDetail?.theme?.logo ? (
                  <Image
                    src={jobDetail.data.jobDetail.theme.logo}
                    width={160}
                    height={60}
                    alt="Company logo"
                    className="max-h-14 w-auto object-contain"
                  />
                ) : (
                  <div className="flex size-12 items-center justify-center rounded-xl bg-gray-100">
                    <Building2 className="size-6 text-gray-500" />
                  </div>
                )}

                <div>
                  <p className="text-sm text-gray-500">Interview with</p>
                  <h3 className="font-semibold text-gray-900">
                    {jobDetail?.data?.jobDetail?.company?.organization_name}
                  </h3>
                </div>
              </div>

              <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
                {/* Job details */}
                <div>
                  <p className="mb-2 text-sm font-medium text-primary">
                    AI Interview
                  </p>

                  <h1 className="mb-4 text-2xl font-semibold tracking-tight sm:text-3xl">
                    {jobDetail?.data?.jobDetail?.title}
                  </h1>

                  <div className="mb-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-gray-500">
                    {jobDetail?.data?.jobDetail?.employment_type && (
                      <div className="flex items-center gap-2">
                        <BriefcaseBusiness className="size-4" />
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
                        <Monitor className="size-4" />
                        <span className="capitalize">
                          {jobDetail.data.jobDetail.work_mode.replaceAll(
                            "_",
                            " ",
                          )}
                        </span>
                      </div>
                    )}

                    {jobDetail?.data?.jobDetail?.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="size-4" />
                        <span>{jobDetail.data.jobDetail.location}</span>
                      </div>
                    )}
                  </div>

                  {jobDetail?.data?.jobDetail?.description && (
                    <div className="mb-8">
                      <h3 className="mb-2 font-semibold">About this role</h3>
                      <p className="leading-7 text-gray-600">
                        {jobDetail.data.jobDetail.description}
                      </p>
                    </div>
                  )}

                  {/* Instructions */}
                  <div className="rounded-xl border bg-gray-50 p-5">
                    <h3 className="mb-4 font-semibold">Before you start</h3>

                    <div className="space-y-4 text-sm text-gray-600">
                      <div className="flex gap-3">
                        <Sparkles className="mt-0.5 size-4 shrink-0" />
                        <p>
                          Questions are generated by AI and may adapt based on
                          your responses.
                        </p>
                      </div>

                      <div className="flex gap-3">
                        <Camera className="mt-0.5 size-4 shrink-0" />
                        <p>
                          Camera and microphone access are required during the
                          interview.
                        </p>
                      </div>

                      <div className="flex gap-3">
                        <MonitorUp className="mt-0.5 size-4 shrink-0" />
                        <p>
                          You may be asked to share your screen during the
                          interview.
                        </p>
                      </div>

                      <div className="flex gap-3">
                        <Clock3 className="mt-0.5 size-4 shrink-0" />
                        <p>
                          You'll have up to{" "}
                          {jobDetail?.data?.jobDetail?.candidate_max_ans_time ??
                            120}{" "}
                          seconds to answer each question.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interview card */}
                <div>
                  <div className="rounded-xl border p-6">
                    <h3 className="mb-5 font-semibold">Interview details</h3>

                    <div className="divide-y">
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
                        value={
                          jobDetail?.data?.jobDetail?.question_retakes ?? 0
                        }
                      />
                    </div>

                    <Button
                      size="lg"
                      className="mt-6 w-full rounded-full"
                      asChild
                      style={
                        themeColor ? { backgroundColor: themeColor } : undefined
                      }
                    >
                      <Link
                        href={`/candidate/interview/${unique_id}/device-check`}
                      >
                        Continue to Device Check
                        <ArrowRight className="ml-2 size-4" />
                      </Link>
                    </Button>

                    <p className="mt-4 text-center text-xs leading-5 text-gray-500">
                      By continuing, you agree to our{" "}
                      <Link
                        href={`${process.env.NEXT_PUBLIC_WEBSITE_URL}/terms-and-conditions`}
                        target="_blank"
                        className="font-medium text-primary hover:underline"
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
      </div>
    </section>
  );
};

export default Interviews;
