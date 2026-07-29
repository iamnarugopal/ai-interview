"use client";
import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import {
  FaCircleCheck,
  FaCopy,
  FaMicrophone,
  FaSpinner,
  FaVideo,
} from "react-icons/fa6";
import { SubmitHandler, useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { AppDispatch } from "@/store/store";
import { useGetCandidateInviteJobDetailQuery } from "@/services/candidate";
import { BiSolidWebcam } from "react-icons/bi";
import { TiMicrophoneOutline } from "react-icons/ti";
import { useCandidateRecorder } from "@/hooks/useCandidateRecorder";
import QRCode from "react-qr-code";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import { Separator } from "@/components/ui/separator";
import Loader from "@/components/ui/loader";
import { Spinner } from "@/components/ui/spinner";
import { BsSoundwave } from "react-icons/bs";
import { setDevices } from "@/store/reducers/common";

interface AskPermissionProps {
  params: Promise<{ unique_id: string }>;
}

interface FormInputs {
  video_input: string;
  audio_input: string;
}

// Local status that drives permission-page UI — separate from recorder status
type PermissionStatus = "idle" | "requesting" | "granted" | "denied";

const AskPermission: React.FC<AskPermissionProps> = ({ params }) => {
  const { register, handleSubmit } = useForm<FormInputs>();
  const router = useRouter();
  const resolvedParams = React.use(params);
  const dispatch = useDispatch<AppDispatch>();
  const unique_id = resolvedParams?.unique_id;
  const [isRetrying, setIsRetrying] = useState(false);

  const { data: jobDetail } = useGetCandidateInviteJobDetailQuery(
    Number(unique_id),
  );
  const { copied, copyToClipboard } = useCopyToClipboard();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [permissionStatus, setPermissionStatus] =
    useState<PermissionStatus>("idle");

  const {
    stream,
    devices,
    micLevel,
    isMicVerified,
    getStream,
    cleanup,
    error,
  } = useCandidateRecorder();

  const themeColor = jobDetail?.data?.jobDetail?.theme?.theme_color;

  // The actual URL to share / QR-encode
  const interviewUrl =
    typeof window !== "undefined" ? window.location.href : "";

  // ─── Wire live stream to preview video element ─────────────────────────────
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  // ─── Sync error from hook into local permission status ────────────────────
  useEffect(() => {
    if (error) setPermissionStatus("denied");
  }, [error]);

  // ─── Cleanup stream on unmount (stream carries over to record page via Redux)
  // We do NOT call cleanup() here because the stream stays alive for the
  // record page. Cleanup happens on the record page unmount instead.

  // ─── Request camera + mic ─────────────────────────────────────────────────
  const requestPermission = async () => {
    setPermissionStatus("requesting");
    setIsRetrying(true);
    try {
      await getStream();
      setPermissionStatus("granted");
    } catch {
      // error state is already set inside the hook
      setPermissionStatus("denied");
    } finally {
      setIsRetrying(false);
    }
  };

  // ─── Submit: store device IDs in Redux then navigate ─────────────────────
  const onSubmit: SubmitHandler<FormInputs> = (data) => {
    if (!data.audio_input || !data.video_input) return;

    dispatch(
      setDevices({
        videoDeviceId: data.video_input,
        audioDeviceId: data.audio_input,
      }),
    );

    // Do NOT cleanup the stream — the record page will reuse it
    router.push(`/interview/${unique_id}/record`);
  };

  const showDevices =
    devices?.audioInputs?.length > 0 && devices?.videoInputs?.length > 0;

  return (
    <section className="bg-gray-50 py-10 lg:py-10 min-h-screen items-center flex">
      <div className="container">
        <div className="bg-white rounded-lg shadow-2xl p-5 sm:p-10">
          {/* Logo */}
          <div className="mb-10 relative text-center">
            <Image
              src={
                jobDetail?.data?.jobDetail?.theme?.logo || "/images/logo.svg"
              }
              width={200}
              height={60}
              alt="Logo"
              priority
              className="h-15 w-auto object-contain mx-auto"
              sizes="(max-width: 768px) 100px, 200px"
            />
          </div>

          {/* ── Idle: ask for permission ── */}
          {permissionStatus === "idle" && (
            <div className="text-center">
              <div className="flex items-center gap-2 text-4xl justify-center mb-5">
                <BiSolidWebcam />
                <span>+</span>
                <TiMicrophoneOutline />
              </div>
              <h6 className="font-semibold mb-5">
                Camera & mic access is needed to continue
              </h6>
              <Button
                className="rounded-full min-w-50 transition-opacity hover:opacity-90"
                size="lg"
                onClick={requestPermission}
                style={themeColor ? { backgroundColor: themeColor } : undefined}
              >
                Ask for permission
              </Button>
            </div>
          )}

          {/* ── Requesting: waiting for browser prompt ── */}
          {permissionStatus === "requesting" && (
            <div className="min-h-55 grid place-items-center">
              <Loader loaderText="Waiting for permission..." />
            </div>
          )}

          {/* ── Denied: show error + QR fallback ── */}
          {permissionStatus === "denied" && error && (
            <div className="mx-auto flex flex-col md:flex-row gap-10 justify-center">
              <div className="text-center shrink-0 w-120">
                <div className="flex items-center gap-2 text-4xl justify-center mb-5">
                  <BiSolidWebcam />
                  <span>+</span>
                  <TiMicrophoneOutline />
                </div>
                <h5 className="text-destructive mb-4">{error}</h5>
                <Button
                  className="rounded-full"
                  type="button"
                  onClick={requestPermission}
                  disabled={isRetrying}
                  style={
                    themeColor ? { backgroundColor: themeColor } : undefined
                  }
                >
                  {isRetrying ? (
                    <FaSpinner className="animate-spin" />
                  ) : (
                    "Try Again"
                  )}
                </Button>
              </div>

              <Separator orientation="vertical" className="hidden md:block" />

              {/* QR / copy-link fallback */}
              <div className="border rounded-lg flex gap-5 p-5  w-120">
                <div className="w-44 shrink-0">
                  {interviewUrl && (
                    <QRCode
                      size={256}
                      style={{
                        height: "auto",
                        maxWidth: "100%",
                        width: "100%",
                      }}
                      value={interviewUrl}
                      viewBox="0 0 256 256"
                    />
                  )}
                </div>
                <div className="grow">
                  <h6 className="mb-2">Having trouble with permission?</h6>
                  <p className="text-sm">
                    Open the interview on another device. Scan the QR code or
                    copy the link below.
                  </p>
                  <div className="mt-4">
                    <Button
                      className="rounded-full"
                      type="button"
                      variant="outline"
                      onClick={() => copyToClipboard(interviewUrl)}
                      disabled={copied}
                    >
                      <FaCopy className="mr-1" />
                      {copied ? "Copied" : "Copy link"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Granted: device selection + preview ── */}
          {showDevices && (
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="flex flex-col gap-5 lg:grow md:flex-row">
                {/* Live preview */}
                <div className="w-full md:w-1/2 aspect-video rounded-2xl overflow-hidden bg-gray-100 shrink-0">
                  {stream ? (
                    <video
                      ref={videoRef}
                      className="w-full aspect-video rounded-md object-cover bg-black"
                      autoPlay
                      playsInline
                      muted
                      style={{ transform: "scaleX(-1)" }}
                    />
                  ) : (
                    <div className="w-full aspect-video bg-black flex items-center justify-center">
                      <Spinner className="size-8 text-white" />
                    </div>
                  )}
                </div>

                {/* Controls */}
                <div className="md:grow">
                  <h6 className="font-semibold mb-3 md:mb-6">
                    Audio & Video test
                  </h6>

                  <div className="flex flex-col gap-4">
                    {/* Camera selector */}
                    <div className="flex gap-4 items-center">
                      <FaVideo className="shrink-0 text-xl" />
                      <div className="grow">
                        <select
                          className="form-select w-full"
                          {...register("video_input", {
                            required: "Video input device is required",
                          })}
                          aria-label="Video Input"
                        >
                          {devices.videoInputs.map((item, index) => (
                            <option value={item.deviceId} key={index}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Microphone selector */}
                    <div className="flex gap-4 items-center">
                      <FaMicrophone className="shrink-0 text-xl" />
                      <div className="grow">
                        <select
                          className="form-select w-full"
                          {...register("audio_input", {
                            required: "Audio input device is required",
                          })}
                          aria-label="Audio Input"
                        >
                          {devices.audioInputs.map((item, index) => (
                            <option value={item.deviceId} key={index}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Mic verification status */}
                  {isMicVerified ? (
                    <div className="mt-3 sm:mt-5 items-center bg-green-50 text-green-700 rounded-lg p-3 flex gap-3">
                      <FaCircleCheck className="shrink-0 text-2xl" />
                      <div className="grow">
                        Microphone check successful! Proceed when ready.
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 sm:mt-5 bg-gray-50 rounded-lg p-3">
                      <strong>Please speak</strong> to verify your microphone is
                      active
                    </div>
                  )}

                  {/* Mic level bar */}
                  <div className="flex gap-4 mt-4 items-center">
                    <BsSoundwave className="shrink-0 text-xl" />
                    <div className="grow">
                      <div className="relative h-5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="absolute inset-0 bg-primary h-full origin-left transition-transform duration-100 ease-out"
                          style={{
                            transform: `scaleX(${(micLevel || 0) / 100})`,
                            ...(themeColor && { backgroundColor: themeColor }),
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit */}
                  <div className="mt-6 flex gap-3 flex-wrap items-center">
                    <Button
                      type="submit"
                      className="rounded-full transition-opacity hover:opacity-90"
                      size="lg"
                      style={
                        themeColor ? { backgroundColor: themeColor } : undefined
                      }
                    >
                      Start Interview
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default AskPermission;
