"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { FiEdit3, FiMapPin } from "react-icons/fi";
import { IoMdCloseCircleOutline } from "react-icons/io";
import {
  MdOutlineCheckCircleOutline,
  MdOutlineWorkOutline,
} from "react-icons/md";
import { HiOutlineOfficeBuilding } from "react-icons/hi";
import { BsBriefcase } from "react-icons/bs";
import { LuUsers } from "react-icons/lu";
import Tooltip from "@/components/ui/tooltip";
import { JobProps, JobWithInvitationCountProps } from "@/types/job";
import { EmploymentTypeList, WorkModeList } from "@/utils/constant";
import type { IconType } from "react-icons";

interface JobCardProps {
  type: string;
  item: JobWithInvitationCountProps;
  jobStatusChangeModalOpen: (type: string, job: JobProps) => void;
}

const stats = [
  {
    key: "invited_count" as const,
    label: "Invited",
    short: "Invited",
    status: "invited",
  },
  {
    key: "ready_for_review_count" as const,
    label: "Ready for Review",
    short: "Review",
    status: "ready_for_review",
  },
  {
    key: "shortlisted_count" as const,
    label: "Shortlisted",
    short: "Shortlist",
    status: "shortlisted",
  },
  {
    key: "closed_count" as const,
    label: "Closed",
    short: "Closed",
    status: "closed",
  },
];

const formatLabel = (
  value: string | null | undefined,
  list: { label: string; value: string | number }[],
) => {
  if (!value) return null;
  return list.find((item) => String(item.value) === value)?.label || value;
};

const formatExperience = (min?: number | null, max?: number | null) => {
  const hasMin = min !== null && min !== undefined && !Number.isNaN(Number(min));
  const hasMax = max !== null && max !== undefined && !Number.isNaN(Number(max));

  if (!hasMin && !hasMax) return null;
  if (hasMin && hasMax) {
    if (Number(min) === Number(max)) return `${min} yrs`;
    return `${min}-${max} yrs`;
  }
  if (hasMin) return `${min}+ yrs`;
  return `≤${max} yrs`;
};

const JobCard = ({ type, item, jobStatusChangeModalOpen }: JobCardProps) => {
  const job = item?.job;
  const jobId = job?.unique_id;
  const isActive = type === "active";

  const employmentType = formatLabel(job?.employment_type, EmploymentTypeList);
  const workMode = formatLabel(job?.work_mode, WorkModeList);
  const experience = formatExperience(job?.experience_min, job?.experience_max);
  const location = job?.location?.trim() || null;
  const openings =
    job?.openings !== null && job?.openings !== undefined
      ? Number(job.openings)
      : null;

  const details = [
    employmentType ? { icon: BsBriefcase, label: employmentType } : null,
    workMode ? { icon: HiOutlineOfficeBuilding, label: workMode } : null,
    location ? { icon: FiMapPin, label: location } : null,
    experience ? { icon: MdOutlineWorkOutline, label: experience } : null,
    openings !== null && !Number.isNaN(openings)
      ? {
          icon: LuUsers,
          label: `${openings} seat${openings === 1 ? "" : "s"}`,
        }
      : null,
  ].filter(Boolean) as Array<{
    icon: IconType;
    label: string;
  }>;

  return (
    <div className="group relative rounded-xl border border-white/8 bg-[#111a22]/90 px-5 py-4 transition-[border-color,background-color] duration-300 hover:border-white/15 hover:bg-[#15202a] sm:px-6 sm:py-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-5">
        {/* Left: title + meta */}
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h4 className="truncate text-base font-semibold tracking-tight text-slate-50 sm:text-lg">
              <Link
                href={`/company/jobs/${jobId}/edit`}
                className="transition-colors hover:text-slate-200"
              >
                {job?.title}
              </Link>
            </h4>
            {!isActive && (
              <Badge
                variant="outline"
                className="border-white/10 bg-white/5 text-slate-400"
              >
                Inactive
              </Badge>
            )}
          </div>

          {details.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-400 sm:text-sm">
              {details.map(({ icon: Icon, label }) => (
                <span key={label} className="inline-flex items-center gap-1.5">
                  <Icon className="size-3.5 shrink-0 text-slate-500" />
                  <span className="truncate">{label}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right cluster: counts + actions */}
        <div className="flex flex-col gap-4 border-t border-white/8 pt-4 sm:flex-row sm:items-center sm:gap-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
          <div className="grid grid-cols-4 gap-2 sm:min-w-72">
            {stats.map((stat) => (
              <Tooltip key={stat.status} title={stat.label}>
                <Link
                  href={`/company/jobs/${jobId}/invites?status=${stat.status}`}
                  className="rounded-md border border-white/8 bg-white/2 px-2.5 py-2 text-center transition-colors hover:border-white/15 hover:bg-white/4"
                >
                  <div className="font-mono text-sm font-semibold tabular-nums text-slate-50 sm:text-base">
                    {item?.[stat.key] ?? 0}
                  </div>
                  <p className="truncate text-[9px] font-medium tracking-wide text-slate-500 uppercase">
                    {stat.short}
                  </p>
                </Link>
              </Tooltip>
            ))}
          </div>

          <div
            aria-hidden
            className="hidden h-9 w-px shrink-0 bg-white/10 sm:block"
          />

          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
            <Tooltip title="Edit">
              <Button size="icon" variant="outline" className="size-9" asChild>
                <Link href={`/company/jobs/${jobId}/edit`}>
                  <FiEdit3 />
                </Link>
              </Button>
            </Tooltip>

            {isActive ? (
              <Tooltip title="Make Inactive">
                <Button
                  size="icon"
                  variant="outline"
                  type="button"
                  className="size-9 text-destructive hover:bg-destructive/15 hover:text-destructive"
                  onClick={() => jobStatusChangeModalOpen("close", job)}
                >
                  <IoMdCloseCircleOutline />
                </Button>
              </Tooltip>
            ) : (
              <Tooltip title="Make Active">
                <Button
                  size="icon"
                  variant="outline"
                  type="button"
                  className="size-9"
                  onClick={() => jobStatusChangeModalOpen("open", job)}
                >
                  <MdOutlineCheckCircleOutline />
                </Button>
              </Tooltip>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobCard;
