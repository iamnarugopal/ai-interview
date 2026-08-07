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
  const URL = `${process.env.NEXT_PUBLIC_WEBSITE_URL}/candidate/interviews/${item?.uniqueId}`;
  const isExpired =
    new Date(item?.expiry_date).getTime() < new Date().getTime();

  return (
    <div
      className={`group relative overflow-hidden rounded-xl border p-5 transition-[border-color,background-color] duration-300 sm:p-6 ${
        isExpired
          ? "border-white/6 bg-[#14181e]/80 opacity-85"
          : "border-white/8 bg-[#111a22]/90 hover:border-white/15 hover:bg-[#15202a]"
      }`}
    >
      <div className="relative">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h5
              className={`mb-2 text-xl leading-tight font-semibold tracking-tight ${
                isExpired ? "text-slate-400" : "text-slate-50"
              }`}
            >
              {item?.first_name} {item?.last_name}
            </h5>

            <div
              className={`flex flex-col flex-wrap gap-3 text-sm sm:flex-row sm:gap-6 ${
                isExpired ? "text-slate-500" : "text-slate-400"
              }`}
            >
              <div className="flex items-center gap-2">
                <MdOutlineMailOutline className="size-4 shrink-0 text-slate-500" />
                <span className="break-all">{item?.email}</span>
              </div>

              <div className="flex items-center gap-2">
                <MdOutlinePhone className="size-4 shrink-0 text-slate-500" />
                <span>
                  +{item?.country_dial} {item?.phone_number}
                </span>
              </div>

              {(item?.status === 1 || item?.status === 2) && (
                <div className="flex items-center gap-2">
                  {item?.status === 1 ? (
                    <Badge
                      variant="outline"
                      className="border-white/10 bg-white/5 text-slate-300"
                    >
                      Invited
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-white/10 bg-white/5 text-slate-300"
                    >
                      Interview Started
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0">
            {isExpired ? (
              <Badge
                variant="outline"
                className="border-white/10 bg-white/5 text-slate-400"
              >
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
                  className="text-destructive hover:bg-destructive/15 hover:text-destructive"
                >
                  <FaRegTrashAlt />
                </Button>
              </Tooltip>
            )}
          </div>
        </div>

        {!isExpired && (
          <div className="mt-5 border-t border-white/6 pt-4">
            <Button
              type="button"
              variant="ghost"
              className="flex h-auto flex-wrap justify-start p-0 text-left text-slate-500 hover:bg-transparent hover:text-slate-300"
              onClick={() => copyToClipboard(URL)}
            >
              <span className="break-all font-medium">{URL}</span>
              <span className="ml-2 flex items-center gap-2">
                <FaRegCopy className="text-sm" />
                {copied && (
                  <Badge
                    variant="outline"
                    className="border-white/10 bg-white/5 text-slate-300"
                  >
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
