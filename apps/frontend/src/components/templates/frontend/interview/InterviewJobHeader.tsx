"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FaArrowLeft,
  FaBriefcase,
  FaBuilding,
  FaClock,
  FaLaptop,
  FaLocationDot,
  FaUserClock,
} from "react-icons/fa6";
import { cn } from "@/lib/utils";
import type { Company } from "@/types/company";
import type { ThemeProps } from "@/types/theme";

export type InterviewJobHeaderJob = {
  title?: string | null;
  employment_type?: string | null;
  work_mode?: string | null;
  experience_min?: number | null;
  experience_max?: number | null;
  location?: string | null;
  theme?: Pick<ThemeProps, "logo" | "company_name"> | null;
  company?: Pick<Company, "organization_name"> | null;
};

export function getInterviewCompanyName(job?: InterviewJobHeaderJob | null) {
  return (
    job?.theme?.company_name?.trim() ||
    job?.company?.organization_name?.trim() ||
    null
  );
}

export function getInterviewThemeLogo(job?: InterviewJobHeaderJob | null) {
  return job?.theme?.logo?.trim() || null;
}

function formatLabel(value?: string | null) {
  return value?.replaceAll("_", " ") ?? "—";
}

function formatDate(value?: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface InterviewJobHeaderProps {
  job?: InterviewJobHeaderJob | null;
  expiryDate?: string | null;
  backHref?: string;
  actions?: ReactNode;
  className?: string;
  /** Hide back navigation (e.g. once interview has started). */
  showBack?: boolean;
  /** Hide employment/meta row and expiry (e.g. once interview has started). */
  showDetails?: boolean;
}

const InterviewJobHeader = ({
  job,
  expiryDate,
  backHref = "/candidate/dashboard",
  actions,
  className,
  showBack = true,
  showDetails = true,
}: InterviewJobHeaderProps) => {
  const themeLogo = getInterviewThemeLogo(job);
  const companyName = getInterviewCompanyName(job);
  const jobTitle = job?.title?.trim() || "Interview";
  const formattedExpiry = formatDate(expiryDate);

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
      value: job?.location?.trim() || "Remote",
    },
  ];

  return (
    <header
      className={cn(
        "border-b border-white/8 bg-[#0b1218]/95 backdrop-blur-md",
        className,
      )}
    >
      <div className="container flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:py-5">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          {showBack ? (
            <Link
              href={backHref}
              aria-label="Go back"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/5 text-slate-300 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-slate-100"
            >
              <FaArrowLeft className="size-4" />
            </Link>
          ) : null}

          <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-white/5">
            {themeLogo ? (
              <Image
                src={themeLogo}
                alt={companyName || "Company logo"}
                width={48}
                height={48}
                className="size-8 object-contain"
                priority
              />
            ) : (
              <FaBuilding className="size-5 text-slate-400" />
            )}
          </div>

          <div className="min-w-0 space-y-0.5">
            {companyName && (
              <p className="truncate text-sm font-medium text-slate-400">
                {companyName}
              </p>
            )}
            <h1 className="truncate text-base font-semibold tracking-tight text-slate-50 sm:text-lg">
              {jobTitle}
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2.5 sm:items-end">
          {showDetails ? (
            <>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-400 sm:justify-end">
                {meta.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <span
                      key={index}
                      className="inline-flex max-w-full items-center gap-2 capitalize"
                    >
                      <Icon className="size-3.5 shrink-0 text-slate-500" />
                      <span className="truncate text-slate-300">
                        {item.value}
                      </span>
                    </span>
                  );
                })}
              </div>

              {formattedExpiry && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-500 sm:justify-end">
                  <span className="inline-flex items-center gap-2">
                    <FaClock className="size-3.5" />
                    Expires {formattedExpiry}
                  </span>
                </div>
              )}
            </>
          ) : null}

          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      </div>
    </header>
  );
};

export default InterviewJobHeader;
