import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Tooltip from "@/components/ui/tooltip";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import { Invitation } from "@/types/invitation";
import React from "react";
import { FaRegCopy, FaRegTrashAlt } from "react-icons/fa";
import { MdOutlineMailOutline, MdOutlinePhone } from "react-icons/md";

interface CandidateInvitedCardProps {
  item: Invitation;
  isDeleteLoading: boolean;
  deleteModalOpen: (candidate: Invitation) => void;
  type: "invited" | "evaluate" | "shortlisted" | "discarded";
}

const CandidateInvitedCard: React.FC<CandidateInvitedCardProps> = ({
  item,
  deleteModalOpen,
  isDeleteLoading,
}) => {
  const { copied, copyToClipboard } = useCopyToClipboard();
  const URL = `${process.env.NEXT_PUBLIC_WEBSITE_URL}/candidate/interview/${item?.uniqueId}`;
  const isExpired =
    new Date(item?.expiry_date).getTime() < new Date().getTime();

  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border transition-all duration-500 p-6 sm:p-8 ${
        isExpired
          ? "border-red-200 bg-linear-to-br from-red-50 via-rose-50 to-white shadow-sm opacity-90"
          : "border-slate-200/70 bg-white shadow-sm hover:shadow-xl"
      }`}
    >
      {/* Expired Styling */}
      {isExpired ? (
        <>
          <div className="absolute inset-0 bg-linear-to-br from-red-100/40 via-transparent to-rose-100/30" />
          <div className="absolute top-0 right-0 w-40 h-full bg-red-300/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-rose-300/10 rounded-full blur-2xl" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 bg-linear-to-br from-slate-50 via-white to-blue-50/30 opacity-70" />
          <div className="absolute -top-10 -right-10 w-40 h-full rounded-full bg-primary/5 blur-3xl" />
        </>
      )}

      <div className="relative">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h5
              className={`text-2xl font-bold leading-tight mb-2 ${
                isExpired ? "text-red-900" : "text-slate-900"
              }`}
            >
              {item?.first_name} {item?.last_name}
            </h5>

            <div
              className={`flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-8 text-sm sm:text-base ${
                isExpired ? "text-red-700/80" : "text-slate-600"
              }`}
            >
              <div className="flex items-center gap-2">
                <MdOutlineMailOutline
                  className={`size-5 ${
                    isExpired ? "text-red-500" : "text-primary"
                  }`}
                />
                <span className="break-all">{item?.email}</span>
              </div>

              <div className="flex items-center gap-2">
                <MdOutlinePhone
                  className={`size-5 ${
                    isExpired ? "text-red-500" : "text-primary"
                  }`}
                />
                <span>
                  +{item?.country_dial} {item?.phone_number}
                </span>
              </div>
              {(item?.status === 1 || item?.status === 2) && (
                <div className="flex items-center gap-2">
                  {item?.status === 1 ? (
                    <Badge variant={"secondary"}>Invited</Badge>
                  ) : (
                    <Badge>Interview Started</Badge>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0">
            {isExpired ? (
              <Badge className="rounded-full px-4 py-2 bg-red-500 text-white font-semibold shadow">
                Expired
              </Badge>
            ) : (
              <Tooltip title="Delete Invite">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => deleteModalOpen(item)}
                  disabled={isDeleteLoading}
                  className="rounded-full border-slate-200 text-red-500 hover:bg-red-500 hover:text-white"
                >
                  <FaRegTrashAlt />
                </Button>
              </Tooltip>
            )}
          </div>
        </div>

        {!isExpired && (
          <div className="pt-4 border-t border-slate-100 mt-5">
            <Button
              type="button"
              variant="ghost"
              className="p-0 h-auto flex flex-wrap justify-start text-left text-slate-500 hover:text-primary hover:bg-transparent"
              onClick={() => copyToClipboard(URL)}
            >
              <span className="break-all font-medium">{URL}</span>

              <span className="flex items-center gap-2 ml-2">
                <FaRegCopy className="text-sm" />
                {copied && (
                  <Badge className="rounded-full bg-emerald-500 text-white">
                    Copied
                  </Badge>
                )}
              </span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CandidateInvitedCard;
