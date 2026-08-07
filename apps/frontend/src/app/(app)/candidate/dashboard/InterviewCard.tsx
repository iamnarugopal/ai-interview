"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FaBriefcase,
  FaBuilding,
  FaCalendarCheck,
  FaClock,
  FaLocationDot,
  FaLaptop,
  FaCirclePlay,
  FaRotateRight,
  FaUserClock,
} from "react-icons/fa6";
import Image from "next/image";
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
  const interviewHref = `/candidate/interviews/${data?.invite?.unique_id}`;
  const themeLogo = job?.theme?.logo?.trim() || null;
  const companyName =
    job?.theme?.company_name?.trim() ||
    job?.company?.organization_name?.trim() ||
    null;

  const meta = [
    {
      icon: FaBriefcase,
      value: formatLabel(job?.employment_type),
    },
    {
      icon: FaLaptop,
      value: formatLabel(job?.work_mode),
    },
    {
      icon: FaUserClock,
      value:
        job?.experience_min != null && job?.experience_max != null
          ? `${job.experience_min}–${job.experience_max} yrs`
          : "—",
    },
    {
      icon: FaLocationDot,
      value: job?.location || "Remote",
    },
  ];

  return (
    <article
      className={`group relative overflow-hidden rounded-xl border transition-[border-color,background-color] duration-200 ${
        isOngoing
          ? "border-white/15 bg-[#15202a]"
          : "border-white/8 bg-[#111a22]/90 hover:border-white/15 hover:bg-[#15202a]"
      }`}
    >
      <div className="relative flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex min-w-0 items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-white/10 bg-white/5 sm:size-12">
              {themeLogo ? (
                <Image
                  src={themeLogo}
                  alt={companyName || "Company logo"}
                  width={48}
                  height={48}
                  className="size-8 object-contain sm:size-9"
                />
              ) : (
                <FaBuilding className="size-5 text-slate-400" />
              )}
            </div>
            <div className="min-w-0">
              {companyName && (
                <p className="truncate text-xs font-medium text-slate-400">
                  {companyName}
                </p>
              )}
              <h2 className="truncate text-base font-semibold tracking-tight text-slate-50 sm:text-lg">
                <Link
                  href={interviewHref}
                  className="transition-colors hover:text-slate-200"
                >
                  {job?.title || "Untitled role"}
                </Link>
              </h2>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
            {meta.map((item, index) => {
              const Icon = item.icon;
              return (
                <span
                  key={index}
                  className="inline-flex max-w-full items-center gap-1.5 capitalize"
                >
                  <Icon className="size-3 shrink-0 text-slate-500" />
                  <span className="truncate text-slate-300">{item.value}</span>
                </span>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            {isOngoing ? (
              <span className="inline-flex items-center gap-1.5">
                <FaClock className="size-3" />
                Started {formatDateTime(data.resumeSession?.startedAt)}
              </span>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <FaCalendarCheck className="size-3" />
                  Invited {formatDate(data?.invite?.created_at)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FaClock className="size-3" />
                  Expires {formatDate(data?.invite?.expiry_date)}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-col items-stretch gap-2 sm:w-auto sm:items-end lg:w-40">
          {isOngoing ? (
            <Badge
              variant="outline"
              className="w-fit gap-1.5 self-end border-white/15 bg-white/5 px-2 py-0.5 text-[10px] tracking-wide text-slate-200 uppercase"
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
              className="w-fit self-end border-white/10 bg-white/5 px-2 py-0.5 text-[10px] tracking-wide text-slate-400 uppercase"
            >
              Available
            </Badge>
          )}
          <Button size="sm" className="w-full justify-between gap-2 sm:min-w-40" asChild>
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
              <ArrowUpRight className="size-3.5 opacity-70" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
