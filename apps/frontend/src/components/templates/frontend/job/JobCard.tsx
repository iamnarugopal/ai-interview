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

const JobCard: React.FC<JobCardProps> = ({
  type,
  item,
  jobStatusChangeModalOpen,
}) => {
  return (
    <>
      <div className="group relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 p-6 lg:p-8">
        {/* Background effects */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-white to-blue-50/40 opacity-80" />
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-gradient-to-br from-primary/10 to-cyan-400/10 blur-3xl" />

        <div className="relative">
          <div className="flex md:items-start flex-col xl:flex-row gap-6 justify-between">
            {/* Left Section */}
            <div className="flex-1 relative z-10">
              <h4 className="font-bold text-2xl lg:text-3xl text-slate-900 mb-4 leading-tight">
                <Link
                  href={`/company/job/${item?.job?.uniqueID}/edit`}
                  className="hover:text-primary transition-colors"
                >
                  {item?.job?.title}
                </Link>
              </h4>

              {/* Tags */}
              {item?.job?.job_tags?.length > 0 && (
                <div className="mb-5 flex flex-wrap gap-3">
                  {item?.job?.job_tags?.map((a, i) => (
                    <Badge
                      key={i}
                      variant="outline"
                      className="rounded-full py-2 px-4 bg-white/80 uppercase text-slate-600 border-slate-200 font-medium"
                    >
                      <FaTag className="mr-2 text-xs" />
                      {a?.tag}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Tooltip title="Invited">
                  <Link
                    href={`/company/job/${item?.job?.uniqueID}/invites?status=invited`}
                    className="rounded-2xl p-4 bg-blue-50 text-blue-700 border border-white/60 shadow-sm hover:shadow-md transition"
                  >
                    <div className="text-2xl font-bold mb-2">
                      {item?.invited_count}
                    </div>
                    <p className="text-sm font-semibold">Invited</p>
                  </Link>
                </Tooltip>

                <Tooltip title="Ready For Review">
                  <Link
                    href={`/company/job/${item?.job?.uniqueID}/invites?status=ready_for_review`}
                    className="rounded-2xl p-4 bg-amber-50 text-amber-700 border border-white/60 shadow-sm hover:shadow-md transition"
                  >
                    <div className="text-2xl font-bold mb-2">
                      {item?.ready_for_review_count}
                    </div>
                    <p className="text-sm font-semibold">Ready For Review</p>
                  </Link>
                </Tooltip>

                <Tooltip title="Shortlisted">
                  <Link
                    href={`/company/job/${item?.job?.uniqueID}/invites?status=shortlisted`}
                    className="rounded-2xl p-4 bg-emerald-50 text-emerald-700 border border-white/60 shadow-sm hover:shadow-md transition"
                  >
                    <div className="text-2xl font-bold mb-2">
                      {item?.shortlisted_count}
                    </div>
                    <p className="text-sm font-semibold">Shortlisted</p>
                  </Link>
                </Tooltip>

                <Tooltip title="Rejected">
                  <Link
                    href={`/company/job/${item?.job?.uniqueID}/invites?status=rejected`}
                    className="rounded-2xl p-4 bg-red-50 text-red-700 border border-white/60 shadow-sm hover:shadow-md transition"
                  >
                    <div className="text-2xl font-bold mb-2">
                      {item?.rejected_count}
                    </div>
                    <p className="text-sm font-semibold">Rejected</p>
                  </Link>
                </Tooltip>
              </div>
            </div>

            {/* Right Actions */}
            <div className="shrink-0 relative z-10">
              <div className="flex flex-wrap gap-3 xl:justify-end">
                {type === "active" && (
                  <Tooltip title="Manage Candidates">
                    <Button
                      size="lg"
                      asChild
                      className="rounded-2xl bg-primary hover:opacity-90"
                    >
                      <Link
                        href={`/company/job/${item?.job?.uniqueID}/invites`}
                      >
                        Manage Candidates
                      </Link>
                    </Button>
                  </Tooltip>
                )}

                <Tooltip title="Edit">
                  <Button
                    variant="outline"
                    size="lg"
                    asChild
                    className="rounded-2xl border-slate-200"
                  >
                    <Link href={`/company/job/${item?.job?.uniqueID}/edit`}>
                      Edit
                    </Link>
                  </Button>
                </Tooltip>

                {type === "active" ? (
                  <Tooltip title="Make Inactivate">
                    <Button
                      size="lg"
                      variant="destructive"
                      className="rounded-2xl"
                      onClick={() =>
                        jobStatusChangeModalOpen("close", item?.job)
                      }
                    >
                      Make Inactivate
                    </Button>
                  </Tooltip>
                ) : (
                  <Tooltip title="Make Activate">
                    <Button
                      size="lg"
                      className="rounded-2xl"
                      onClick={() =>
                        jobStatusChangeModalOpen("open", item?.job)
                      }
                    >
                      Make Activate
                    </Button>
                  </Tooltip>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default JobCard;
