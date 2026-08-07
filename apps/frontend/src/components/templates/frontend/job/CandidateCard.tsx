"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Tooltip from "@/components/ui/tooltip";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import { Invitation } from "@/types/invitation";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { FaAward, FaBan, FaEye, FaRegCopy } from "react-icons/fa";
import { BsBriefcase } from "react-icons/bs";
import { FiPhone } from "react-icons/fi";
import { HiOutlineMail } from "react-icons/hi";
import { MdOutlineCancel } from "react-icons/md";
import { TbArrowBackUp } from "react-icons/tb";

/** 1=Invited, 2=Interview Started, 3=Interview Completed, 4=Shortlisted, 5=Rejected, 6=Expired, 7=Cancelled */
export type CandidateStatus = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type CandidateStatusAction =
  | "shortlisted"
  | "ready_for_review"
  | "rejected"
  | "cancelled";

const STATUS_LABELS: Record<CandidateStatus, string> = {
  1: "Invited",
  2: "Interview Started",
  3: "Interview Completed",
  4: "Shortlisted",
  5: "Rejected",
  6: "Expired",
  7: "Cancelled",
};

const STATUS_BADGE_CLASS: Record<CandidateStatus, string> = {
  1: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  2: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  3: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  4: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  5: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  6: "border-orange-500/30 bg-orange-500/10 text-orange-300",
  7: "border-white/10 bg-white/5 text-slate-400",
};

const formatDate = (value?: string) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toStatus = (status: number): CandidateStatus => {
  if (status >= 1 && status <= 7) return status as CandidateStatus;
  return 1;
};

const isTerminalStatus = (status: CandidateStatus) =>
  status === 5 || status === 6 || status === 7;

export interface CandidateCardProps {
  item: Invitation;
  /** Job unique id used for interview / job links. Falls back to item.job_unique_id. */
  jobId?: string;
  showJobTitle?: boolean;
  showInviteLink?: boolean;
  isActionLoading?: boolean;
  onCancel?: (candidate: Invitation) => void;
  onStatusAction?: (
    type: CandidateStatusAction,
    candidate: Invitation,
  ) => void;
}

const CandidateCard = ({
  item,
  jobId: jobIdProp,
  showJobTitle = false,
  showInviteLink = false,
  isActionLoading = false,
  onCancel,
  onStatusAction,
}: CandidateCardProps) => {
  const { copied, copyToClipboard } = useCopyToClipboard();
  const status = toStatus(item.status);
  const isClosed = isTerminalStatus(status);
  const isInviteExpired =
    (status === 1 || status === 2) &&
    !!item.expiry_date &&
    new Date(item.expiry_date).getTime() < Date.now();
  const isMuted = isClosed || isInviteExpired;
  const jobId = jobIdProp || item.job_unique_id;
  const canViewDetails =
    !!jobId &&
    !!item.unique_id &&
    status !== 1 &&
    status !== 2 &&
    status !== 7;
  const interviewHref = canViewDetails
    ? `/company/jobs/${jobId}/interviews/${item.unique_id}`
    : null;
  const inviteUrl = `${process.env.NEXT_PUBLIC_WEBSITE_URL}/candidate/interviews/${item.unique_id}`;
  const phone =
    item.country_dial || item.phone_number
      ? `+${item.country_dial || ""} ${item.phone_number || ""}`.trim()
      : "";
  const badgeStatus: CandidateStatus = isInviteExpired ? 6 : status;

  return (
    <div
      className={`group relative overflow-hidden rounded-xl border p-5 transition-[border-color,background-color,transform] duration-300 sm:p-6 ${
        isMuted
          ? "border-white/6 bg-[#14181e]/80 opacity-90"
          : "border-white/8 bg-[#111a22]/90 hover:-translate-y-0.5 hover:border-white/15 hover:bg-[#15202a]"
      }`}
    >
      <div className="relative flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h6
              className={`text-lg leading-tight font-semibold tracking-tight lg:text-xl ${
                isMuted ? "text-slate-400" : "text-slate-50"
              }`}
            >
              {interviewHref ? (
                <Link
                  href={interviewHref}
                  className="transition-colors hover:text-slate-200"
                >
                  {item.first_name} {item.last_name}
                </Link>
              ) : (
                <>
                  {item.first_name} {item.last_name}
                </>
              )}
            </h6>
            <Badge
              variant="outline"
              className={STATUS_BADGE_CLASS[badgeStatus]}
            >
              {STATUS_LABELS[badgeStatus]}
            </Badge>
          </div>

          <div className="mb-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-400">
            <span className="inline-flex items-center gap-1.5 break-all">
              <HiOutlineMail className="size-3.5 shrink-0 text-slate-500" />
              {item.email}
            </span>
            {phone && (
              <span className="inline-flex items-center gap-1.5">
                <FiPhone className="size-3.5 shrink-0 text-slate-500" />
                {phone}
              </span>
            )}
            {showJobTitle && jobId && item.job_title && (
              <Link
                href={`/company/jobs/${jobId}/edit`}
                className="group/job inline-flex items-center gap-1.5 transition-colors hover:text-slate-200"
              >
                <BsBriefcase className="size-3.5 shrink-0 text-slate-500" />
                <span>{item.job_title}</span>
                <ArrowUpRight className="size-3.5 shrink-0 text-slate-500 opacity-70 transition-transform duration-300 group-hover/job:translate-x-0.5 group-hover/job:-translate-y-0.5 group-hover/job:text-slate-300 group-hover/job:opacity-100" />
              </Link>
            )}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium tracking-wide text-slate-500">
            <span>
              Invited:{" "}
              <span className="text-slate-400">
                {formatDate(item.created_at)}
              </span>
            </span>
            <span>
              Last updated:{" "}
              <span className="text-slate-400">
                {formatDate(item.updated_at)}
              </span>
            </span>
          </div>

          {showInviteLink && !isInviteExpired && (status === 1 || status === 2) && (
            <button
              type="button"
              onClick={() => copyToClipboard(inviteUrl)}
              className="mt-3 inline-flex max-w-full items-center gap-2 text-left text-xs text-slate-500 transition-colors hover:text-slate-300"
            >
              <FaRegCopy className="size-3 shrink-0" />
              <span className="truncate">{inviteUrl}</span>
              {copied && (
                <Badge
                  variant="outline"
                  className="shrink-0 border-white/10 bg-white/5 text-slate-300"
                >
                  Copied
                </Badge>
              )}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 xl:justify-end">
          {interviewHref && (
            <Tooltip title="View details">
              <Button size="icon" variant="outline" asChild>
                <Link href={interviewHref}>
                  <FaEye />
                </Link>
              </Button>
            </Tooltip>
          )}

          {showInviteLink &&
            !isInviteExpired &&
            (status === 1 || status === 2) && (
              <Tooltip title="Copy invite link">
                <Button
                  size="icon"
                  variant="outline"
                  type="button"
                  onClick={() => copyToClipboard(inviteUrl)}
                >
                  <FaRegCopy />
                </Button>
              </Tooltip>
            )}

          {status === 3 && onStatusAction && (
            <Tooltip title="Shortlist">
              <Button
                size="icon"
                variant="outline"
                type="button"
                disabled={isActionLoading}
                onClick={() => onStatusAction("shortlisted", item)}
              >
                <FaAward />
              </Button>
            </Tooltip>
          )}

          {status === 4 && onStatusAction && (
            <Tooltip title="Move back to review">
              <Button
                size="icon"
                variant="outline"
                type="button"
                disabled={isActionLoading}
                onClick={() => onStatusAction("ready_for_review", item)}
              >
                <TbArrowBackUp />
              </Button>
            </Tooltip>
          )}

          {(status === 3 || status === 4) && onStatusAction && (
            <Tooltip title="Reject">
              <Button
                size="icon"
                variant="outline"
                type="button"
                disabled={isActionLoading}
                className="text-destructive hover:bg-destructive/15 hover:text-destructive"
                onClick={() => onStatusAction("rejected", item)}
              >
                <FaBan />
              </Button>
            </Tooltip>
          )}

          {(status === 1 || status === 2) &&
            !isInviteExpired &&
            onCancel && (
              <Tooltip title="Cancel">
                <Button
                  size="icon"
                  variant="outline"
                  type="button"
                  disabled={isActionLoading}
                  onClick={() => onCancel(item)}
                >
                  <MdOutlineCancel />
                </Button>
              </Tooltip>
            )}
        </div>
      </div>
    </div>
  );
};

export default CandidateCard;
