import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Tooltip from "@/components/ui/tooltip";
import Link from "next/link";
import React from "react";
import { FaAward, FaEye, FaStar } from "react-icons/fa";
import { IoMdArchive } from "react-icons/io";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { TbArrowBackUp } from "react-icons/tb";
import { Invitation } from "@/types/invitation";
dayjs.extend(relativeTime);

interface CandidateCardProps {
  item: Invitation;
  params: { job_id: string };
  type: string;
  statusModalOpen?: (type: string, candidate: Invitation) => void;
}

const CandidateCard: React.FC<CandidateCardProps> = ({
  item,
  params,
  type,
  statusModalOpen,
}) => {
  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border p-5 sm:p-6 lg:p-7 transition-all duration-500 ${
        type === "discarded"
          ? "border-red-200 bg-gradient-to-br from-red-50 via-rose-50 to-white shadow-sm"
          : "border-slate-200/70 bg-white shadow-sm hover:shadow-xl hover:-translate-y-1"
      }`}
    >
      {/* Background Effects */}
      {type === "discarded" ? (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-red-100/30 via-transparent to-rose-100/20" />
          <div className="absolute top-0 right-0 w-40 h-40 bg-red-300/10 rounded-full blur-3xl" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 opacity-70" />
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary/5 blur-3xl" />
        </>
      )}

      <div className="relative flex flex-col xl:flex-row gap-6 xl:items-center justify-between">
        {/* Candidate Info */}
        <div className="flex-1 min-w-0">
          <h6 className="text-xl lg:text-2xl font-bold mb-2 leading-tight">
            <Link
              href={`/company/job/${params?.job_id}/interview/${item?.uniqueId}`}
              className={`transition-colors ${
                type === "discarded"
                  ? "text-red-900 hover:text-red-700"
                  : "text-slate-900 hover:text-primary"
              }`}
            >
              {item?.first_name} {item?.last_name}
            </Link>
          </h6>

          <p
            className={`text-sm sm:text-base mb-2 break-all ${
              type === "discarded" ? "text-red-700/70" : "text-slate-500"
            }`}
          >
            {item?.email}
          </p>

          <p
            className={`text-sm font-medium ${
              type === "discarded" ? "text-red-600/70" : "text-slate-400"
            }`}
          >
            Last Updated: {dayjs(item?.updated_at).fromNow()}
          </p>
        </div>

        {/* Status + Actions */}
        <div className="flex flex-wrap items-center gap-3 xl:justify-end">
          {type === "discarded" && (
            <Badge className="rounded-full px-4 py-2 bg-red-500 text-white font-semibold shadow">
              Discarded
            </Badge>
          )}

          {/* View */}
          <Tooltip title="View Submitted Answers">
            <Button
              size="icon"
              variant="outline"
              asChild
              className="rounded-full border-slate-200 hover:bg-primary hover:text-white"
            >
              <Link
                href={`/company/job/${params?.job_id}/interview/${item?.uniqueId}`}
              >
                <FaEye />
              </Link>
            </Button>
          </Tooltip>

          {type === "discarded" ? (
            <Tooltip title="Move back to evaluate">
              <Button
                size="icon"
                type="button"
                variant="outline"
                className="rounded-full border-slate-200 hover:bg-amber-500 hover:text-white"
                onClick={() =>
                  statusModalOpen && statusModalOpen("evaluate", item)
                }
              >
                <TbArrowBackUp />
              </Button>
            </Tooltip>
          ) : (
            <>
              {type === "evaluate" && (
                <Tooltip title="Shortlist">
                  <Button
                    size="icon"
                    type="button"
                    variant="outline"
                    className="rounded-full border-slate-200 hover:bg-emerald-500 hover:text-white"
                    onClick={() =>
                      statusModalOpen && statusModalOpen("shortlisted", item)
                    }
                  >
                    <FaAward />
                  </Button>
                </Tooltip>
              )}

              {type === "shortlisted" && (
                <Tooltip title="Move back to evaluate">
                  <Button
                    size="icon"
                    type="button"
                    variant="outline"
                    className="rounded-full border-slate-200 hover:bg-amber-500 hover:text-white"
                    onClick={() =>
                      statusModalOpen && statusModalOpen("evaluate", item)
                    }
                  >
                    <TbArrowBackUp />
                  </Button>
                </Tooltip>
              )}

              <Tooltip title="Discard">
                <Button
                  size="icon"
                  variant="outline"
                  type="button"
                  className="rounded-full border-slate-200 text-red-500 hover:bg-red-500 hover:text-white"
                  onClick={() =>
                    statusModalOpen && statusModalOpen("discarded", item)
                  }
                >
                  <IoMdArchive />
                </Button>
              </Tooltip>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CandidateCard;
