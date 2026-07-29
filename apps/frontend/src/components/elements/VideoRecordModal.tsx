import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FaMicrophone, FaVideo } from "react-icons/fa";
import { SubmitHandler, useForm } from "react-hook-form";
import CountdownTimer from "./CountdownTimer";
import { Badge } from "../ui/badge";
import { toast } from "react-toastify";

import { VideoProps } from "@/types/video";

import { AlertCircleIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { VideoPlayer } from "./VideoPlayer";
import { useUploadVideoMutation } from "@/services/video";
import { VideoModalType } from "@/types/job";

import { useCompanyRecorder } from "@/hooks/useCompanyRecorder";
import { Spinner } from "../ui/spinner";
import { getExtension } from "@/utils/video";
import { formatSecondsToHHMMSS } from "@/utils/common";

interface VideoRecordModalProps {
  modalType: VideoModalType;
  isVideoModalOpen: boolean;
  videoModalClose: () => void;
  handleSelectVideoCallback?: (a: VideoProps) => void;
}

interface VideoModalInputs {
  video_input: string;
  audio_input: string;
}

const VideoRecordModal: React.FC<VideoRecordModalProps> = ({
  modalType,
  isVideoModalOpen,
  videoModalClose,
  handleSelectVideoCallback,
}) => {
  const {
    register,
    reset,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<VideoModalInputs>({
    defaultValues: {
      audio_input: "",
      video_input: "",
    },
  });

  const [uploadVideo, { isLoading: uploadVideoLoading }] =
    useUploadVideoMutation();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const {
    stream,
    devices,
    status,
    requestPermission,
    handleClose,
    error,
    startCountdown,
    countdownValue,
    recordingTime,
    stopRecording,
    recordedBlob,
    recordAgain,
    getFile,
    setVideoDevice,
    setAudioDevice,
  } = useCompanyRecorder();
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const onSubmit: SubmitHandler<VideoModalInputs> = (data) => {
    console.log(data);
  };

  const handleUploadVideo = async () => {
    const file = getFile();
    if (!file || file.size === 0) {
      toast.error("Invalid video");
      return;
    }
    const extension = getExtension(file.type) || "webm";
    const fileName = `recording-${new Date().getTime()}.${extension}`;
    try {
      const formData = new FormData();
      formData.append("video", file, fileName);
      const res = await uploadVideo(formData).unwrap();
      if (res?.success) {
        handleClose();
        handleSelectVideoCallback?.(res?.data as VideoProps);
        videoModalClose();
        toast.success(res?.message);
      } else {
        throw new Error(res?.message);
      }
    } catch (error: any) {
      toast.error(error?.message || "Something went wrong.");
    }
  };

  useEffect(() => {
    if (isVideoModalOpen) {
      requestPermission();
    }
  }, [isVideoModalOpen]);

  useEffect(() => {
    if (!isVideoModalOpen) {
      handleClose();
    }
  }, [isVideoModalOpen]);

  // useEffect(() => {
  //   return () => {
  //     handleClose();
  //   };
  // }, [handleClose]);

  // useEffect(() => {
  //   if (!isVideoModalOpen || !stream) return;

  //   const frame = requestAnimationFrame(() => {
  //     const video = videoRef.current;

  //     if (!video) return;

  //     if (video.srcObject !== stream) {
  //       video.srcObject = stream;
  //     }
  //   });

  //   return () => {
  //     cancelAnimationFrame(frame);

  //     if (videoRef.current) {
  //       videoRef.current.srcObject = null;
  //     }
  //   };
  // }, [stream, isVideoModalOpen]);

  const videoCallbackRef = useCallback(
    (node: HTMLVideoElement | null) => {
      if (!node || !stream) return;
      if (node.srcObject !== stream) {
        node.srcObject = stream;
      }
    },
    [stream],
  );

  useEffect(() => {
    if (devices) {
      if (devices?.audioInputs?.length && devices?.videoInputs?.length) {
        reset({
          video_input: devices.videoInputs[0].deviceId,
          audio_input: devices.audioInputs[0].deviceId,
        });
      }
    }
  }, [devices]);

  useEffect(() => {
    if (!recordedBlob) return;

    const url = URL.createObjectURL(recordedBlob);
    setVideoUrl(url);

    return () => {
      URL.revokeObjectURL(url); // 🧹 cleanup
    };
  }, [recordedBlob]);

  return (
    <>
      <Dialog open={isVideoModalOpen} onOpenChange={videoModalClose}>
        <DialogContent
          className="sm:max-w-150"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {error ? (
                "Error"
              ) : (
                <>
                  {modalType === "intro"
                    ? "Intro Video"
                    : modalType === "question"
                      ? "Question Video"
                      : "Intro Video"}
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          <DialogBody>
            {status === "permission" ? (
              <Alert variant="destructive" className="flex items-center">
                <Spinner className="size-10" />
                <AlertTitle className="text-xl">
                  Requesting permission...
                </AlertTitle>
              </Alert>
            ) : error ? (
              <div>
                <Alert variant="destructive" className="">
                  <AlertCircleIcon />
                  <AlertTitle>Permission denied</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
                <Button onClick={requestPermission} className="mt-4">
                  Try Again
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)}>
                <div className="flex flex-col gap-5">
                  {!recordedBlob ? (
                    <>
                      <div className="relative rounded-md overflow-hidden">
                        {stream ? (
                          <div>
                            <video
                              ref={videoCallbackRef}
                              className="w-full aspect-video rounded-md object-cover bg-black"
                              autoPlay
                              playsInline
                              muted
                              style={{ transform: "scaleX(-1)" }}
                            />
                          </div>
                        ) : (
                          <div className="w-full aspect-video bg-black flex items-center justify-center">
                            <Spinner className="size-8 text-white" />
                          </div>
                        )}
                        {status === "recording" && (
                          <div className="absolute top-3 left-3 z-10 flex gap-2">
                            <div className="bg-black text-white px-2 py-1 text-xs rounded-md flex gap-1 items-center">
                              <span className="w-2 h-2 bg-destructive inline-block rounded-full"></span>{" "}
                              REC
                            </div>
                            <Badge className="bg-black text-white hover:bg-black">
                              {formatSecondsToHHMMSS(recordingTime)}
                            </Badge>
                          </div>
                        )}
                        {status === "countdown" && (
                          <CountdownTimer
                            count={Number(countdownValue)}
                            isOverlay={true}
                          />
                        )}
                      </div>

                      {devices?.audioInputs?.length > 0 &&
                        devices?.videoInputs?.length > 0 && (
                          <>
                            <div className="grid gap-2 sm:gap-6 sm:grid-cols-2">
                              <div className="flex gap-3 items-center">
                                <div
                                  className={`shrink-0 text-xl ${status === "recording" || status === "countdown" ? "text-gray-400" : "text-primary"}`}
                                >
                                  <FaVideo />
                                </div>
                                <div className="grow">
                                  <select
                                    className="form-select"
                                    {...register("video_input", {
                                      required: "Video device is required",
                                      onChange: (e) =>
                                        setVideoDevice(e.target.value),
                                    })}
                                    disabled={
                                      status === "recording" ||
                                      status === "countdown"
                                    }
                                    aria-label="Video Input"
                                  >
                                    {devices?.videoInputs?.map(
                                      (item, index) => (
                                        <option
                                          value={item?.deviceId}
                                          key={index}
                                        >
                                          {item?.label}
                                        </option>
                                      ),
                                    )}
                                  </select>
                                </div>
                              </div>
                              <div className="flex gap-3 items-center">
                                <div
                                  className={`shrink-0 text-xl ${status === "recording" || status === "countdown" ? "text-gray-400" : "text-primary"}`}
                                >
                                  <FaMicrophone />
                                </div>
                                <div className="grow">
                                  <select
                                    className="form-select"
                                    {...register("audio_input", {
                                      required: "Audio device is required",
                                      onChange: (e) =>
                                        setAudioDevice(e.target.value),
                                    })}
                                    disabled={
                                      status === "recording" ||
                                      status === "countdown"
                                    }
                                    aria-label="Audio Input"
                                  >
                                    {devices?.audioInputs?.map(
                                      (item, index) => (
                                        <option
                                          value={item?.deviceId}
                                          key={index}
                                        >
                                          {item?.label}
                                        </option>
                                      ),
                                    )}
                                  </select>{" "}
                                </div>
                              </div>
                            </div>

                            <div className="text-center flex flex-wrap gap-2 justify-center">
                              {(status === "ready" ||
                                status === "countdown") && (
                                <Button
                                  type="button"
                                  onClick={startCountdown}
                                  disabled={status === "countdown"}
                                >
                                  Start Recording
                                </Button>
                              )}
                              {status === "recording" && (
                                <Button
                                  onClick={stopRecording}
                                  type="button"
                                  variant={"destructive"}
                                >
                                  Stop Recording
                                </Button>
                              )}
                            </div>
                          </>
                        )}
                    </>
                  ) : (
                    <>
                      <div className="relative">
                        {videoUrl && (
                          <div className="aspect-video bg-gray-200 rounded-xl overflow-hidden">
                            <VideoPlayer src={videoUrl} />
                          </div>
                        )}
                      </div>
                      <div className="text-center flex flex-wrap gap-2 justify-center">
                        <Button
                          type="button"
                          onClick={handleUploadVideo}
                          disabled={uploadVideoLoading}
                        >
                          {uploadVideoLoading ? "Uploading..." : "Looks Good"}
                        </Button>
                        <Button
                          type="button"
                          variant={"outline"}
                          onClick={recordAgain}
                          disabled={uploadVideoLoading}
                        >
                          Record Again
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </form>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default VideoRecordModal;
