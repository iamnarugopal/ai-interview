import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Tooltip from "@/components/ui/tooltip";
import Link from "next/link";
import React from "react";
import { FaAward, FaEye } from "react-icons/fa";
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
  const isClosed = type === "closed";

  return (
    <div
      className={`group relative overflow-hidden rounded-xl border p-5 transition-[border-color,background-color,transform] duration-300 sm:p-6 ${
        isClosed
          ? "border-white/6 bg-[#14181e]/80 opacity-90"
          : "border-white/8 bg-[#111a22]/90 hover:-translate-y-0.5 hover:border-white/15 hover:bg-[#15202a]"
      }`}
    >
      <div className="relative flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
        <div className="min-w-0 flex-1">
          <h6 className="mb-2 text-lg leading-tight font-semibold tracking-tight lg:text-xl">
            <Link
              href={`/company/jobs/${params?.job_id}/interviews/${item?.uniqueId}`}
              className={`transition-colors ${
                isClosed
                  ? "text-slate-400 hover:text-slate-300"
                  : "text-slate-50 hover:text-slate-200"
              }`}
            >
              {item?.first_name} {item?.last_name}
            </Link>
          </h6>

          <p
            className={`mb-1.5 text-sm break-all ${
              isClosed ? "text-slate-500" : "text-slate-400"
            }`}
          >
            {item?.email}
          </p>

          <p className="text-xs font-medium tracking-wide text-slate-500">
            Updated {dayjs(item?.updated_at).fromNow()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 xl:justify-end">
          {item?.status === 5 && (
            <Badge
              variant="outline"
              className="border-white/10 bg-white/5 text-slate-300"
            >
              Rejected
            </Badge>
          )}
          {item?.status === 6 && (
            <Badge
              variant="outline"
              className="border-white/10 bg-white/5 text-slate-300"
            >
              Expired
            </Badge>
          )}
          {item?.status === 7 && (
            <Badge
              variant="outline"
              className="border-white/10 bg-white/5 text-slate-300"
            >
              Cancelled
            </Badge>
          )}

          <Tooltip title="View Submitted Answers">
            <Button size="icon" variant="outline" asChild>
              <Link
                href={`/company/jobs/${params?.job_id}/interviews/${item?.uniqueId}`}
              >
                <FaEye />
              </Link>
            </Button>
          </Tooltip>

          {!isClosed && (
            <>
              {type === "ready_for_review" && (
                <Tooltip title="Shortlist">
                  <Button
                    size="icon"
                    type="button"
                    variant="outline"
                    onClick={() =>
                      statusModalOpen && statusModalOpen("shortlisted", item)
                    }
                  >
                    <FaAward />
                  </Button>
                </Tooltip>
              )}

              {type === "shortlisted" && (
                <Tooltip title="Move back to review">
                  <Button
                    size="icon"
                    type="button"
                    variant="outline"
                    onClick={() =>
                      statusModalOpen &&
                      statusModalOpen("ready_for_review", item)
                    }
                  >
                    <TbArrowBackUp />
                  </Button>
                </Tooltip>
              )}

              <Tooltip title="Reject">
                <Button
                  size="icon"
                  variant="outline"
                  type="button"
                  className="text-destructive hover:bg-destructive/15 hover:text-destructive"
                  onClick={() =>
                    statusModalOpen && statusModalOpen("rejected", item)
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
