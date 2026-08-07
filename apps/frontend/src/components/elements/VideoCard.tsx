import React from "react";
import { VideoProps } from "@/types/video";
import { FaCheckCircle, FaPlay, FaPlus, FaTrash } from "react-icons/fa";
import { Badge } from "../ui/badge";
import Tooltip from "../ui/tooltip";
import { Button } from "../ui/button";
import { MdModeEditOutline } from "react-icons/md";
import { convertUTCToLocal } from "@/utils/common";
import { Clock3 } from "lucide-react";

interface VideoRowProps {
  index: number;
  item: VideoProps;
  showVideoModal: (video: VideoProps) => void;
  showEditModal: (video: VideoProps) => void;
  setIsVideoDeleteConfirmModalOpen: React.Dispatch<
    React.SetStateAction<string | null>
  >;
  isSelectButtonShow: boolean;
  handleSelectVideoCallback: ((video: VideoProps) => void) | undefined;
  jobVideos?: VideoProps[] | [];
}

const VideoCard = ({
  item,
  handleSelectVideoCallback,
  isSelectButtonShow,
  setIsVideoDeleteConfirmModalOpen,
  showEditModal,
  showVideoModal,
  jobVideos,
}: VideoRowProps) => {
  const isSelected =
    jobVideos && jobVideos.some((v) => Number(v?.id) === Number(item?.id));

  return (
    <div className="group relative h-full overflow-hidden rounded-xl border border-white/8 bg-[#111a22] transition-[border-color,background-color,transform] duration-300 hover:-translate-y-0.5 hover:border-white/15 hover:bg-[#15202a]">
      <div className="relative aspect-video overflow-hidden bg-white/5">
        <img
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          src={item?.cloudinary_thumbnail_url}
          alt={item?.display_name || item?.file_original_name}
        />

        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/25 to-transparent" />

        <button
          type="button"
          onClick={() => showVideoModal(item)}
          className="absolute inset-0 flex items-center justify-center"
        >
          <div className="flex size-14 items-center justify-center rounded-full border border-white/25 bg-black/35 text-xl text-white backdrop-blur-md transition-transform duration-300 hover:scale-110">
            <FaPlay className="ml-0.5" />
          </div>
        </button>

        <div className="absolute top-3 left-3">
          <Badge
            variant="outline"
            className="border-white/15 bg-black/40 px-2.5 py-1 text-[11px] tracking-wide text-slate-200 uppercase backdrop-blur-sm"
          >
            {item?.is_recorded === 1 ? "Recorded" : "Uploaded"}
          </Badge>
        </div>
      </div>

      <div className="p-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 text-base leading-snug font-semibold text-slate-100 lg:text-lg">
            {item?.display_name || item?.file_original_name}
          </h3>

          <div className="flex shrink-0 items-center gap-1.5">
            <Tooltip title="Edit">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                onClick={() => showEditModal(item)}
              >
                <MdModeEditOutline className="text-base" />
              </Button>
            </Tooltip>

            <Tooltip title="Delete">
              <Button
                variant="outline"
                size="icon"
                type="button"
                className="size-8 text-destructive hover:bg-destructive/15 hover:text-destructive"
                onClick={() =>
                  setIsVideoDeleteConfirmModalOpen(String(item?.id))
                }
              >
                <FaTrash className="text-xs" />
              </Button>
            </Tooltip>
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Clock3 className="size-4" />
          <span>{convertUTCToLocal(item?.created_at)}</span>
        </div>

        {isSelectButtonShow && (
          <div className="mt-4">
            {isSelected ? (
              <Button type="button" size="default" disabled className="w-full">
                <FaCheckCircle className="mr-2" />
                Selected
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="default"
                className="w-full"
                onClick={() =>
                  handleSelectVideoCallback
                    ? handleSelectVideoCallback(item)
                    : null
                }
              >
                <FaPlus className="mr-2" />
                Select Video
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoCard;
