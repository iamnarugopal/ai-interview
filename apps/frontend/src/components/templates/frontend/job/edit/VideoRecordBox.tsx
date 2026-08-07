import { Button } from "@/components/ui/button";
import dynamic from "next/dynamic";
import React, { useCallback, useState } from "react";
import { RiGalleryView2, RiVideoAddFill } from "react-icons/ri";
const VideoRecordModal = dynamic(
  () => import("@/components/elements/VideoRecordModal"),
  { ssr: false },
);
import { FaPlay } from "react-icons/fa";
import Image from "next/image";
import { useFormContext } from "react-hook-form";

import Loader from "@/components/ui/loader";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import VideoLibrary from "@/components/elements/VideoLibrary";
import Tooltip from "@/components/ui/tooltip";
import { VideoProps } from "@/types/video";
import { IoMdClose } from "react-icons/io";
import { VideoPlayer } from "@/components/elements/VideoPlayer";
import { VideoModalType } from "@/types/job";

interface VideoRecordBoxProps {
  modalType: VideoModalType;
  value: string;
  index?: number;
  setJobVideos: React.Dispatch<React.SetStateAction<VideoProps[] | []>>;
  jobVideos: VideoProps[] | [];
}

const VideoRecordBox: React.FC<VideoRecordBoxProps> = ({
  modalType,
  value,
  index,
  setJobVideos,
  jobVideos,
}) => {
  const {
    setValue,
    watch,
    formState: { errors },
  } = useFormContext();

  const [isVideoModalOpen, setIsVideoModalOpen] = useState<boolean>(false);
  const [isVideoPlayModelOpen, setIsVideoPlayModelOpen] = useState<
    number | null
  >(null);

  const [isVideoLibraryOpen, setIsVideoLibraryOpen] = useState<boolean>(false);

  const [videoLibraryAction, setVideoLibraryAction] = useState<
    "select" | "replace"
  >("select");

  const videoModalOpen = async () => {
    setIsVideoModalOpen(true);
  };

  const videoModalClose = () => {
    setIsVideoModalOpen(false);
  };

  const videoPlayModalOpen = (id: any) => {
    setIsVideoPlayModelOpen(id);
  };

  const videoPlayModalClose = () => {
    setIsVideoPlayModelOpen(null);
  };

  const handleOpenVideoLibrary = (action: "select" | "replace" = "select") => {
    setVideoLibraryAction(action);
    setIsVideoLibraryOpen(true);
  };

  const handleCloseVideoLibrary = () => {
    setIsVideoLibraryOpen(false);
    setVideoLibraryAction("select");
  };

  const handleSelectVideoCallback = (video: VideoProps) => {
    setJobVideos((prev) => {
      let updatedVideos = [...prev];
      if (videoLibraryAction === "replace") {
        if (modalType === "intro") {
          const existingIntroId = Number(watch("intro_video_library_id"));

          updatedVideos = updatedVideos.filter(
            (v) => Number(v.id) !== existingIntroId,
          );
        }

        if (modalType === "question" && index !== undefined) {
          const existingQuestionId = Number(
            watch(`questions.${index}.video_library_id`),
          );

          updatedVideos = updatedVideos.filter(
            (v) => Number(v.id) !== existingQuestionId,
          );
        }
      }
      const map = new Map(updatedVideos.map((v) => [Number(v.id), v]));
      map.set(Number(video.id), video);
      return Array.from(map.values());
    });

    if (modalType === "intro") {
      setValue("intro_video_library_id", String(video?.id));
    }
    if (modalType === "question" && index !== undefined) {
      setValue(`questions.${index}.video_library_id`, String(video?.id));
    }
    handleCloseVideoLibrary();
  };

  const [scrollParent, setScrollParent] = useState<HTMLElement | null>(null);

  const contentRef = useCallback((node: HTMLElement | null) => {
    if (node) setScrollParent(node);
  }, []);

  const removeVideo = () => {
    if (!value) return;
    const videoId = String(value);
    const introVideoId = watch("intro_video_library_id");
    const questions = watch("questions") || [];

    const isUsedInIntro =
      modalType !== "intro" && String(introVideoId) === videoId;
    const isUsedInQuestions = questions.some((q: any, i: number) => {
      if (modalType === "question" && i === index) return false; // skip current
      return String(q.video_library_id) === videoId;
    });
    const isStillUsed = isUsedInIntro || isUsedInQuestions;

    if (!isStillUsed) {
      setJobVideos((prev) => prev.filter((a) => String(a?.id) !== videoId));
    }
    if (modalType === "intro") {
      setValue("intro_video_library_id", "");
    }
    if (modalType === "question" && index !== undefined) {
      setValue(`questions.${index}.video_library_id`, "");
    }
  };

  const videoStreamUrl: string | undefined =
    value && jobVideos?.length
      ? jobVideos?.find((v) => Number(v?.id) == Number(value))
          ?.cloudinary_stream_url
      : undefined;

  const videoThumbnail: string | undefined =
    value && jobVideos?.length
      ? jobVideos?.find((v) => Number(v?.id) == Number(value))
          ?.cloudinary_thumbnail_url
      : undefined;

  return (
    <>
      {videoThumbnail ? (
        <div className="aspect-video overflow-hidden rounded-xl border border-white/8 bg-[#111a22] hover:border-primary cursor-pointer w-full group relative">
          <div className="relative h-full w-full">
            <Image
              src={
                videoThumbnail
                  ? videoThumbnail
                  : "/images/video-placeholder.jpg"
              }
              fill
              alt="Uploaded Video"
              className="rounded-md object-cover"
              priority
              sizes="500px, (min-width:575px) 270px"
            />
            <div
              className="flex flex-wrap gap-4 absolute top-0 left-0 w-full h-full z-1 bg-black/20 items-center justify-center cursor-pointer text-2xl shadow text-slate-400"
              role="button"
              onClick={() => videoPlayModalOpen(value)}
            >
              <FaPlay />
            </div>
          </div>
          {videoThumbnail ? (
            <>
              <div className="absolute top-2 right-2 z-10">
                <Tooltip
                  title="Remove Video"
                  side="left"
                  sideOffset={8}
                  align="center"
                >
                  <Button
                    className=""
                    size="icon"
                    type="button"
                    aria-label="Remove Video"
                    onClick={removeVideo}
                  >
                    <IoMdClose />
                  </Button>
                </Tooltip>
              </div>
              <div className="absolute bottom-2 right-2 z-10">
                <Tooltip
                  title="Open Video Library"
                  side="left"
                  sideOffset={8}
                  align="center"
                >
                  <Button
                    className=""
                    size="icon"
                    type="button"
                    aria-label="Open Video Library"
                    onClick={() => handleOpenVideoLibrary("replace")}
                  >
                    <RiGalleryView2 />
                  </Button>
                </Tooltip>
              </div>
            </>
          ) : (
            <div className="absolute w-full h-full top-0 left-0 bg-[#0b1218]/80 z-20">
              <Loader />
            </div>
          )}
        </div>
      ) : (
        <div
          className={`rounded-xl border-2 border-dashed border-white/15 bg-[#111a22] p-4 h-auto sm:h-50 grid place-items-center text-center w-full group relative`}
        >
          <div>
            <div className="mb-4 text-primary">
              <RiVideoAddFill className="size-10" />
            </div>

            <Button
              className="hover:bg-primary hover:text-white"
              onClick={videoModalOpen}
              type="button"
              variant={"secondary"}
            >
              {modalType === "intro"
                ? "Record intro video"
                : modalType === "question"
                  ? "Record video"
                  : "Record video"}
            </Button>
            <div className="my-2 text-xs text-slate-500">Or</div>
            <Button
              className="hover:bg-primary hover:text-white"
              onClick={() => handleOpenVideoLibrary("select")}
              type="button"
              variant={"secondary"}
            >
              Upload / Select from Library
            </Button>
          </div>
        </div>
      )}

      <VideoRecordModal
        modalType={modalType}
        isVideoModalOpen={isVideoModalOpen}
        videoModalClose={videoModalClose}
        handleSelectVideoCallback={handleSelectVideoCallback}
      />

      <Dialog open={!!isVideoPlayModelOpen} onOpenChange={videoPlayModalClose}>
        <DialogContent className="sm:max-w-150">
          <DialogHeader>
            <DialogTitle>Play Video</DialogTitle>
          </DialogHeader>
          <DialogBody className="">
            <div>
              {videoStreamUrl && videoStreamUrl !== undefined && (
                <div className="aspect-video overflow-hidden rounded-xl bg-white/5">
                  <VideoPlayer src={videoStreamUrl} />
                </div>
              )}
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>

      <Dialog open={isVideoLibraryOpen} onOpenChange={handleCloseVideoLibrary}>
        <DialogContent className="sm:max-w-250">
          <DialogHeader>
            <DialogTitle>Select from Library or Upload Video</DialogTitle>
          </DialogHeader>
          <DialogBody className="p-0 overflow-hidden">
            <div
              ref={contentRef}
              className="overflow-y-auto"
              style={{ maxHeight: "70vh" }}
            >
              {scrollParent && (
                <VideoLibrary
                  isSelectButtonShow={true}
                  scrollParent={scrollParent}
                  handleSelectVideoCallback={handleSelectVideoCallback}
                  jobVideos={jobVideos}
                />
              )}
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default VideoRecordBox;
