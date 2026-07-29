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
    <div className="group h-full relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-500">
      <div className="relative aspect-video overflow-hidden rounded-t-3xl bg-slate-100">
        <img
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          src={item?.cloudinary_thumbnail_url}
          alt={item?.display_name || item?.file_original_name}
        />

        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/20 to-transparent" />

        <button
          type="button"
          onClick={() => showVideoModal(item)}
          className="absolute inset-0 flex items-center justify-center"
        >
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white text-2xl shadow-lg hover:scale-110 transition-transform duration-300">
            <FaPlay className="ml-1" />
          </div>
        </button>

        <div className="absolute top-4 left-4">
          {item?.is_recorded === 1 ? (
            <Badge className="rounded-full px-3 py-1 bg-emerald-500 text-white border-none shadow">
              Recorded
            </Badge>
          ) : (
            <Badge className="rounded-full px-3 py-1 bg-white text-slate-800 border-none shadow">
              Uploaded
            </Badge>
          )}
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className="font-semibold text-base lg:text-lg text-slate-900 line-clamp-2 leading-snug">
            {item?.display_name || item?.file_original_name}
          </h3>

          <div className="flex items-center gap-2 shrink-0">
            <Tooltip title="Edit">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="w-9 h-9 rounded-full border-slate-200 text-primary hover:bg-primary hover:text-white"
                onClick={() => showEditModal(item)}
              >
                <MdModeEditOutline className="text-lg" />
              </Button>
            </Tooltip>

            <Tooltip title="Delete">
              <Button
                variant="outline"
                size="icon"
                type="button"
                className="w-9 h-9 rounded-full border-slate-200 text-red-500 hover:bg-red-500 hover:text-white"
                onClick={() =>
                  setIsVideoDeleteConfirmModalOpen(String(item?.id))
                }
              >
                <FaTrash className="text-sm" />
              </Button>
            </Tooltip>
          </div>
        </div>

        <div className="flex items-center text-sm text-slate-500 gap-2">
          <Clock3 className="size-4" />
          <span>{convertUTCToLocal(item?.created_at)}</span>
        </div>

        {isSelectButtonShow && (
          <div className="mt-4">
            {isSelected ? (
              <Button
                type="button"
                size="lg"
                disabled
                className="w-full rounded-2xl bg-emerald-500 hover:bg-emerald-500 text-white"
              >
                <FaCheckCircle className="mr-2" />
                Selected
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full rounded-2xl border-primary text-primary hover:bg-primary hover:text-white"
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
