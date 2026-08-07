"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import React from "react";
import { Badge } from "@/components/ui/badge";
import { FaTag } from "react-icons/fa6";
import Tooltip from "@/components/ui/tooltip";
import { JobProps, JobWithInvitationCountProps } from "@/types/job";

interface JobCardProps {
  type: string;
  item: JobWithInvitationCountProps;
  jobStatusChangeModalOpen: (type: string, job: JobProps) => void;
}

const stats = [
  {
    key: "invited_count" as const,
    label: "Invited",
    status: "invited",
  },
  {
    key: "ready_for_review_count" as const,
    label: "Ready For Review",
    status: "ready_for_review",
  },
  {
    key: "shortlisted_count" as const,
    label: "Shortlisted",
    status: "shortlisted",
  },
  {
    key: "closed_count" as const,
    label: "Closed",
    status: "closed",
  },
];

const JobCard: React.FC<JobCardProps> = ({
  type,
  item,
  jobStatusChangeModalOpen,
}) => {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-white/8 bg-[#111a22]/90 p-5 transition-[border-color,background-color,transform] duration-300 hover:-translate-y-0.5 hover:border-white/15 hover:bg-[#15202a] lg:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-slate-400/35 to-transparent opacity-50 transition-opacity duration-300 group-hover:opacity-100"
      />

      <div className="relative flex flex-col justify-between gap-6 xl:flex-row md:items-start">
        <div className="min-w-0 flex-1">
          <h4 className="mb-4 text-xl leading-tight font-semibold tracking-tight text-slate-50 lg:text-2xl">
            <Link
              href={`/company/jobs/${item?.job?.uniqueID}/edit`}
              className="transition-colors hover:text-slate-200"
            >
              {item?.job?.title}
            </Link>
          </h4>

          {item?.job?.job_tags?.length > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {item?.job?.job_tags?.map((a, i) => (
                <Badge
                  key={i}
                  variant="outline"
                  className="rounded-md border-white/10 bg-white/3 px-3 py-1 text-[11px] font-medium tracking-wide text-slate-400 uppercase"
                >
                  <FaTag className="mr-1.5 text-[10px]" />
                  {a?.tag}
                </Badge>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((stat) => (
              <Tooltip key={stat.status} title={stat.label}>
                <Link
                  href={`/company/jobs/${item?.job?.uniqueID}/invites?status=${stat.status}`}
                  className="rounded-lg border border-white/8 bg-white/2 p-3.5 transition-colors hover:border-white/15 hover:bg-white/4"
                >
                  <div className="mb-1 font-mono text-2xl font-light tracking-tight text-slate-50 tabular-nums">
                    {item?.[stat.key]}
                  </div>
                  <p className="text-xs font-medium tracking-wide text-slate-500">
                    {stat.label}
                  </p>
                </Link>
              </Tooltip>
            ))}
          </div>
        </div>

        <div className="shrink-0">
          <div className="flex flex-wrap gap-2 xl:justify-end">
            {type === "active" && (
              <Tooltip title="Manage Candidates">
                <Button size="default" asChild>
                  <Link href={`/company/jobs/${item?.job?.uniqueID}/invites`}>
                    Manage Candidates
                  </Link>
                </Button>
              </Tooltip>
            )}

            <Tooltip title="Edit">
              <Button variant="outline" size="default" asChild>
                <Link href={`/company/jobs/${item?.job?.uniqueID}/edit`}>
                  Edit
                </Link>
              </Button>
            </Tooltip>

            {type === "active" ? (
              <Tooltip title="Make Inactivate">
                <Button
                  size="default"
                  variant="destructive"
                  onClick={() => jobStatusChangeModalOpen("close", item?.job)}
                >
                  Make Inactivate
                </Button>
              </Tooltip>
            ) : (
              <Tooltip title="Make Activate">
                <Button
                  size="default"
                  onClick={() => jobStatusChangeModalOpen("open", item?.job)}
                >
                  Make Activate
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
