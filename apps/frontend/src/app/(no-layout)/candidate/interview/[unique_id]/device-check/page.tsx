"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { SubmitHandler, useForm } from "react-hook-form";

import {
  FaArrowRight,
  FaCircleCheck,
  FaCircleExclamation,
  FaMicrophone,
  FaRotate,
  FaSpinner,
  FaVideo,
  FaWifi,
} from "react-icons/fa6";
import { BsSoundwave } from "react-icons/bs";

import { Button } from "@/components/ui/button";
import { AppDispatch } from "@/store/store";
import { setDevices } from "@/store/reducers/common";
import { useCandidateRecorder } from "@/hooks/useCandidateRecorder";
import { useGetCandidateInviteJobDetailQuery } from "@/services/candidate";

interface DeviceCheckProps {
  params: Promise<{
    unique_id: string;
  }>;
}

interface FormInputs {
  video_input: string;
  audio_input: string;
}

type PermissionStatus = "idle" | "requesting" | "granted" | "denied";

type InternetStatus = "checking" | "online" | "offline";

const DeviceCheck = ({ params }: DeviceCheckProps) => {
  const { unique_id } = React.use(params);

  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();

  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [permissionStatus, setPermissionStatus] =
    useState<PermissionStatus>("idle");

  const [internetStatus, setInternetStatus] =
    useState<InternetStatus>("checking");

  const [isRetrying, setIsRetrying] = useState(false);

  const { register, handleSubmit, watch, setValue } = useForm<FormInputs>();

  const selectedVideo = watch("video_input");
  const selectedAudio = watch("audio_input");

  const {
    stream,
    devices,
    micLevel,
    isMicVerified,
    getStream,
    cleanup,
    error,
    setAudioDevice,
    setVideoDevice,
  } = useCandidateRecorder();

  const { data: jobDetail } = useGetCandidateInviteJobDetailQuery(
    Number(unique_id),
  );

  const themeColor = jobDetail?.data?.jobDetail?.theme?.theme_color;

  // =========================================================
  // Camera preview
  // =========================================================

  /**
   * Callback ref fixes the first-load camera issue.
   *
   * The stream may exist before the <video> element mounts.
   * This callback runs whenever the element itself becomes
   * available, so we can attach the existing stream.
   */
  const handleVideoRef = useCallback(
    (video: HTMLVideoElement | null) => {
      videoRef.current = video;

      if (!video || !stream) return;

      if (video.srcObject !== stream) {
        video.srcObject = stream;
      }

      video.play().catch((err) => {
        console.error("Unable to play camera preview:", err);
      });
    },
    [stream],
  );

  /**
   * Also handle stream replacement when the user changes
   * camera/microphone.
   */
  useEffect(() => {
    const video = videoRef.current;

    if (!video || !stream) return;

    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }

    video.play().catch((err) => {
      console.error("Unable to play camera preview:", err);
    });
  }, [stream]);

  // =========================================================
  // Permission errors
  // =========================================================

  useEffect(() => {
    if (error) {
      setPermissionStatus("denied");
    }
  }, [error]);

  // =========================================================
  // Sync actual selected devices with form
  // =========================================================

  useEffect(() => {
    if (devices.videoInputs.length && !selectedVideo) {
      const deviceId =
        stream?.getVideoTracks()[0]?.getSettings().deviceId ||
        devices.videoInputs[0].deviceId;

      setValue("video_input", deviceId);
    }

    if (devices.audioInputs.length && !selectedAudio) {
      const deviceId =
        stream?.getAudioTracks()[0]?.getSettings().deviceId ||
        devices.audioInputs[0].deviceId;

      setValue("audio_input", deviceId);
    }
  }, [devices, stream, selectedVideo, selectedAudio, setValue]);

  // =========================================================
  // Internet check
  // =========================================================

  const checkInternet = useCallback(async () => {
    if (!navigator.onLine) {
      setInternetStatus("offline");
      return;
    }

    setInternetStatus("checking");

    const controller = new AbortController();

    const timeout = window.setTimeout(() => {
      controller.abort();
    }, 5000);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/health`,
        {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        },
      );

      setInternetStatus(response.ok ? "online" : "offline");
    } catch {
      setInternetStatus("offline");
    } finally {
      window.clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    checkInternet();

    const handleOnline = () => {
      checkInternet();
    };

    const handleOffline = () => {
      setInternetStatus("offline");
    };

    window.addEventListener("online", handleOnline);

    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);

      window.removeEventListener("offline", handleOffline);
    };
  }, [checkInternet]);

  // =========================================================
  // Request camera + microphone
  // =========================================================

  const requestPermission = async () => {
    setPermissionStatus("requesting");
    setIsRetrying(true);

    try {
      await getStream();

      setPermissionStatus("granted");
    } catch {
      setPermissionStatus("denied");
    } finally {
      setIsRetrying(false);
    }
  };

  // =========================================================
  // Actual stream readiness
  // =========================================================

  const hasCamera = !!stream
    ?.getVideoTracks()
    .some((track) => track.readyState === "live" && track.enabled);

  const hasMicrophone = !!stream
    ?.getAudioTracks()
    .some((track) => track.readyState === "live" && track.enabled);

  const showDeviceCheck = permissionStatus === "granted" && !!stream;

  const canStart =
    hasCamera &&
    hasMicrophone &&
    !!selectedVideo &&
    !!selectedAudio &&
    isMicVerified &&
    internetStatus === "online";

  // =========================================================
  // Device change
  // =========================================================

  const handleVideoDeviceChange = async (deviceId: string) => {
    try {
      await setVideoDevice(deviceId);
    } catch (err) {
      console.error("Unable to switch camera:", err);
    }
  };

  const handleAudioDeviceChange = async (deviceId: string) => {
    try {
      await setAudioDevice(deviceId);
    } catch (err) {
      console.error("Unable to switch microphone:", err);
    }
  };

  // =========================================================
  // Start interview
  // =========================================================

  const onSubmit: SubmitHandler<FormInputs> = (data) => {
    if (!canStart) return;

    dispatch(
      setDevices({
        videoDeviceId: data.video_input,
        audioDeviceId: data.audio_input,
      }),
    );

    /**
     * This stream is only for testing.
     *
     * /record will create a fresh stream using the selected
     * device IDs stored in Redux.
     */
    cleanup();

    router.push(`/candidate/interview/${unique_id}/record`);
  };

  return (
    <section className="py-10">
      <div className="container">
        <div className="">
          {/* Header */}

          <div className="mb-8 text-center">
            <Image
              src={
                jobDetail?.data?.jobDetail?.theme?.logo || "/images/logo.svg"
              }
              width={180}
              height={60}
              alt="Company logo"
              priority
              className="mx-auto max-h-14 w-auto object-contain"
            />

            <h1 className="mt-6 text-2xl font-semibold">Device Check</h1>

            <p className="mt-2 text-sm text-gray-500">
              Make sure your camera, microphone and internet connection are
              ready.
            </p>
          </div>

          {permissionStatus === "idle" && (
            <div className="mx-auto max-w-md text-center">
              <div className="mb-6 flex justify-center gap-4 text-4xl">
                <span>
                  <FaVideo />
                </span>
                <span>+</span>
                <span>
                  <FaMicrophone />
                </span>
              </div>

              <h3 className="font-semibold">
                Camera and microphone access required
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                We need access to your camera and microphone for the interview.
              </p>

              <Button
                type="button"
                size="lg"
                onClick={requestPermission}
                className="mt-6 rounded-full"
                style={
                  themeColor
                    ? {
                        backgroundColor: themeColor,
                      }
                    : undefined
                }
              >
                Allow Camera & Microphone
              </Button>
            </div>
          )}

          {/* ============================================= */}
          {/* Requesting */}
          {/* ============================================= */}

          {permissionStatus === "requesting" && (
            <div className="grid min-h-60 place-items-center">
              <div className="text-center">
                <FaSpinner className="mx-auto size-8 animate-spin" />

                <p className="mt-4 text-sm text-gray-500">
                  Waiting for browser permission...
                </p>
              </div>
            </div>
          )}

          {/* ============================================= */}
          {/* Permission denied */}
          {/* ============================================= */}

          {permissionStatus === "denied" && (
            <div className="mx-auto max-w-md text-center">
              <FaCircleExclamation className="mx-auto size-10 text-destructive" />

              <h3 className="mt-4 font-semibold">Device permission required</h3>

              <p className="mt-2 text-sm text-gray-500">
                {error || "Please allow access to your camera and microphone."}
              </p>

              <Button
                type="button"
                onClick={requestPermission}
                disabled={isRetrying}
                className="mt-6 rounded-full"
              >
                {isRetrying ? (
                  <>
                    <FaSpinner className="animate-spin" />
                    Checking...
                  </>
                ) : (
                  <>
                    <FaRotate />
                    Try Again
                  </>
                )}
              </Button>
            </div>
          )}

          {/* ============================================= */}
          {/* Device check */}
          {/* ============================================= */}

          {showDeviceCheck && (
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="grid gap-8 lg:grid-cols-2">
                {/* ===================================== */}
                {/* Camera preview */}
                {/* ===================================== */}

                <div>
                  <div className="aspect-video overflow-hidden rounded-xl bg-black">
                    <video
                      ref={handleVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="size-full object-cover"
                      style={{
                        transform: "scaleX(-1)",
                      }}
                    />
                  </div>

                  <div
                    className={`mt-3 flex items-center gap-2 text-sm ${
                      hasCamera ? "text-green-700" : "text-destructive"
                    }`}
                  >
                    {hasCamera ? (
                      <>
                        <FaCircleCheck />
                        Camera working
                      </>
                    ) : (
                      <>
                        <FaCircleExclamation />
                        Camera unavailable
                      </>
                    )}
                  </div>
                </div>

                {/* ===================================== */}
                {/* Settings */}
                {/* ===================================== */}

                <div>
                  <div className="space-y-5">
                    {/* Camera selector */}

                    <div>
                      <label className="mb-2 flex items-center gap-2 text-sm font-medium">
                        <FaVideo />
                        Camera
                      </label>

                      <select
                        className="form-select w-full"
                        {...register("video_input", {
                          required: true,

                          onChange: async (event) => {
                            await handleVideoDeviceChange(event.target.value);
                          },
                        })}
                      >
                        {devices.videoInputs.map((device) => (
                          <option key={device.deviceId} value={device.deviceId}>
                            {device.label || "Camera"}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Microphone selector */}

                    <div>
                      <label className="mb-2 flex items-center gap-2 text-sm font-medium">
                        <FaMicrophone />
                        Microphone
                      </label>

                      <select
                        className="form-select w-full"
                        {...register("audio_input", {
                          required: true,

                          onChange: async (event) => {
                            await handleAudioDeviceChange(event.target.value);
                          },
                        })}
                      >
                        {devices.audioInputs.map((device) => (
                          <option key={device.deviceId} value={device.deviceId}>
                            {device.label || "Microphone"}
                          </option>
                        ))}
                      </select>

                      {/* Mic meter */}

                      <div className="mt-4 flex items-center gap-3">
                        <BsSoundwave className="shrink-0 text-lg" />

                        <div className="h-3 grow overflow-hidden rounded-full bg-gray-100">
                          <div
                            className="h-full origin-left transition-transform duration-100"
                            style={{
                              transform: `scaleX(${
                                Math.min(Math.max(micLevel || 0, 0), 100) / 100
                              })`,
                              backgroundColor: themeColor || "var(--primary)",
                            }}
                          />
                        </div>
                      </div>

                      {/* Mic status */}

                      <div className="mt-2 text-sm">
                        {!hasMicrophone ? (
                          <span className="flex items-center gap-2 text-destructive">
                            <FaCircleExclamation />
                            Microphone unavailable
                          </span>
                        ) : isMicVerified ? (
                          <span className="flex items-center gap-2 text-green-700">
                            <FaCircleCheck />
                            Microphone working
                          </span>
                        ) : (
                          <span className="flex items-center gap-2 text-gray-500">
                            <FaSpinner className="animate-spin" />
                            Speak to test your microphone...
                          </span>
                        )}
                      </div>
                    </div>

                    {/* ================================= */}
                    {/* Internet */}
                    {/* ================================= */}

                    <div className="rounded-lg border p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <FaWifi />

                          <div>
                            <p className="text-sm font-medium">
                              Internet connection
                            </p>

                            <p className="text-xs text-gray-500">
                              Required for AI interview
                            </p>
                          </div>
                        </div>

                        {internetStatus === "checking" && (
                          <FaSpinner className="animate-spin text-gray-500" />
                        )}

                        {internetStatus === "online" && (
                          <div className="flex items-center gap-2 text-sm text-green-700">
                            <FaCircleCheck />
                            Connected
                          </div>
                        )}

                        {internetStatus === "offline" && (
                          <div className="flex items-center gap-2 text-sm text-destructive">
                            <FaCircleExclamation />
                            Offline
                          </div>
                        )}
                      </div>

                      {internetStatus === "offline" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="mt-3"
                          onClick={checkInternet}
                        >
                          <FaRotate />
                          Check again
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* ================================= */}
                  {/* Start */}
                  {/* ================================= */}

                  <Button
                    type="submit"
                    size="lg"
                    disabled={!canStart}
                    className="mt-7 w-full rounded-full"
                    style={
                      themeColor && canStart
                        ? {
                            backgroundColor: themeColor,
                          }
                        : undefined
                    }
                  >
                    Start Interview
                    <FaArrowRight />
                  </Button>

                  {!canStart && (
                    <p className="mt-3 text-center text-xs text-gray-500">
                      {!isMicVerified && hasMicrophone
                        ? "Speak into your microphone to complete the device check."
                        : internetStatus === "offline"
                          ? "An internet connection is required to continue."
                          : "Complete the device check to continue."}
                    </p>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default DeviceCheck;
