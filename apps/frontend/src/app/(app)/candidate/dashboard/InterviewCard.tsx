"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FaBriefcase,
  FaCalendarCheck,
  FaClock,
  FaLocationDot,
  FaLaptop,
  FaCirclePlay,
  FaRotateRight,
  FaUserClock,
} from "react-icons/fa6";
import Link from "next/link";
import { CandidateDashboardJobDataResponse } from "@/types/candidate";
import { ArrowUpRight } from "lucide-react";

function formatLabel(value?: string) {
  return value?.replaceAll("_", " ") ?? "—";
}

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function InterviewCard({
  data,
}: {
  data: CandidateDashboardJobDataResponse;
}) {
  const job = data?.job;
  const isOngoing = Boolean(data?.resumeSession);
  const interviewHref = `/candidate/interviews/${data?.invite?.uniqueId}`;

  const meta = [
    {
      icon: FaBriefcase,
      label: "Type",
      value: formatLabel(job?.employment_type),
    },
    {
      icon: FaLaptop,
      label: "Mode",
      value: formatLabel(job?.work_mode),
    },
    {
      icon: FaUserClock,
      label: "Experience",
      value:
        job?.experience_min != null && job?.experience_max != null
          ? `${job.experience_min}–${job.experience_max} yrs`
          : "—",
    },
    {
      icon: FaLocationDot,
      label: "Location",
      value: job?.location || "Remote / not set",
    },
  ];

  return (
    <article
      className={`group relative overflow-hidden rounded-xl border transition-[border-color,background-color,transform] duration-300 ${
        isOngoing
          ? "border-white/15 bg-[#15202a]"
          : "border-white/8 bg-[#111a22]/90 hover:border-white/15 hover:bg-[#15202a]"
      } hover:-translate-y-0.5`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-slate-400/40 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100"
      />

      <div className="relative flex flex-col gap-6 p-5 lg:flex-row lg:items-stretch lg:justify-between lg:gap-8 lg:p-6">
        <div className="min-w-0 flex-1">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="mb-2 text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
                Invitation
              </p>
              <h2 className="text-xl leading-tight font-semibold tracking-tight text-slate-50 lg:text-2xl">
                <Link
                  href={interviewHref}
                  className="transition-colors hover:text-slate-200"
                >
                  {job?.title || "Untitled role"}
                </Link>
              </h2>
            </div>

            {isOngoing ? (
              <Badge
                variant="outline"
                className="gap-1.5 border-white/15 bg-white/5 px-2.5 py-1 text-[11px] tracking-wide text-slate-200 uppercase"
              >
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-slate-300 opacity-50" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-slate-300" />
                </span>
                In progress
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-white/10 bg-white/5 px-2.5 py-1 text-[11px] tracking-wide text-slate-400 uppercase"
              >
                Available
              </Badge>
            )}
          </div>

          <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {meta.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-lg border border-white/8 bg-white/2 px-3 py-2.5"
                >
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase">
                    <Icon className="size-3" />
                    {item.label}
                  </div>
                  <p className="truncate text-sm capitalize text-slate-200">
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-5 border-t border-white/6 pt-4">
            {isOngoing ? (
              <div className="flex items-start gap-2.5">
                <FaClock className="mt-0.5 size-3.5 text-slate-500" />
                <div>
                  <p className="text-[10px] font-medium tracking-[0.16em] text-slate-500 uppercase">
                    Started
                  </p>
                  <p className="mt-1 text-sm text-slate-200">
                    {formatDateTime(data.resumeSession?.startedAt)}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-2.5">
                  <FaCalendarCheck className="mt-0.5 size-3.5 text-slate-500" />
                  <div>
                    <p className="text-[10px] font-medium tracking-[0.16em] text-slate-500 uppercase">
                      Invited
                    </p>
                    <p className="mt-1 text-sm text-slate-200">
                      {formatDate(data?.invite?.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <FaClock className="mt-0.5 size-3.5 text-slate-500" />
                  <div>
                    <p className="text-[10px] font-medium tracking-[0.16em] text-slate-500 uppercase">
                      Expires
                    </p>
                    <p className="mt-1 text-sm text-slate-200">
                      {formatDate(data?.invite?.expiry_date)}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-col justify-end border-t border-white/6 pt-4 lg:w-48 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <Button size="default" className="w-full justify-between gap-2" asChild>
            <Link href={interviewHref}>
              <span className="inline-flex items-center gap-2">
                {isOngoing ? (
                  <>
                    <FaRotateRight className="size-3.5" />
                    Resume
                  </>
                ) : (
                  <>
                    <FaCirclePlay className="size-3.5" />
                    Start
                  </>
                )}
              </span>
              <ArrowUpRight className="size-4 opacity-70 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </Button>
          <p className="mt-3 text-center text-[11px] tracking-wide text-slate-500 lg:text-left">
            {isOngoing ? "Continue where you left off" : "Open interview flow"}
          </p>
        </div>
      </div>
    </article>
  );
}
