"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";

import {
  FaBriefcase,
  FaBuilding,
  FaCircle,
  FaClock,
  FaMicrophone,
  FaPhoneSlash,
  FaSpinner,
  FaVolumeHigh,
} from "react-icons/fa6";

import { toast } from "react-toastify";

import { Button } from "@/components/ui/button";

import { selectedDevices } from "@/store/reducers/common";

import { useGetCandidateInviteJobDetailQuery } from "@/services/candidate";

import {
  useCreateInterviewSessionMutation,
  useGetQuestionAudioMutation,
} from "@/services/candidateInterview";

import {
  CreateInterviewSessionResponse,
  InterviewQuestion,
} from "@/types/candidate-interview";

interface RecordProps {
  params: Promise<{
    unique_id: string;
  }>;
}

type StartStatus = "idle" | "starting" | "started" | "error";

const Record = ({ params }: RecordProps) => {
  const { unique_id } = React.use(params);

  const router = useRouter();

  // =========================================================
  // Refs
  // =========================================================

  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);

  const cameraStreamRef = useRef<MediaStream | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Keep current blob URL so we can revoke it later
  const audioUrlRef = useRef<string | null>(null);

  // =========================================================
  // Redux
  // =========================================================

  const { videoDeviceId, audioDeviceId } = useSelector(selectedDevices);

  // =========================================================
  // API
  // =========================================================

  const {
    data: jobDetail,
    isLoading: isJobDetailLoading,
    isError,
    error,
  } = useGetCandidateInviteJobDetailQuery(Number(unique_id));

  const [createInterviewSession] = useCreateInterviewSessionMutation();

  const [getQuestionAudio] = useGetQuestionAudioMutation();

  // =========================================================
  // State
  // =========================================================

  const [startStatus, setStartStatus] = useState<StartStatus>("idle");

  const [session, setSession] = useState<
    CreateInterviewSessionResponse["session"] | null
  >(null);

  const [currentQuestion, setCurrentQuestion] =
    useState<InterviewQuestion | null>(null);

  const [isAISpeaking, setIsAISpeaking] = useState(false);

  const [isAudioLoading, setIsAudioLoading] = useState(false);

  const [canAnswer, setCanAnswer] = useState(false);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // =========================================================
  // Derived
  // =========================================================

  const interviewStarted = startStatus === "started";

  const isStarting = startStatus === "starting";

  const themeColor = jobDetail?.data?.jobDetail?.theme?.theme_color;

  const jobTitle = jobDetail?.data?.jobDetail?.title || "Interview";

  const companyName =
    jobDetail?.data?.jobDetail?.company?.first_name ||
    jobDetail?.data?.jobDetail?.company?.organization_name ||
    "";

  // =========================================================
  // Cleanup streams
  // =========================================================

  const stopStreams = useCallback(() => {
    cameraStreamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    cameraStreamRef.current = null;

    if (cameraVideoRef.current) {
      cameraVideoRef.current.srcObject = null;
    }
  }, []);

  // =========================================================
  // Cleanup audio
  // =========================================================

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;

    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }

    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }

    setIsAISpeaking(false);
  }, []);

  // =========================================================
  // Page cleanup
  // =========================================================

  useEffect(() => {
    return () => {
      cameraStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      if (audioRef.current) {
        audioRef.current.pause();
      }

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  // =========================================================
  // Camera
  // =========================================================

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Camera and microphone are not supported by this browser.",
      );
    }

    // Stop previous stream if somehow one exists
    cameraStreamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    const constraints: MediaStreamConstraints = {
      video: videoDeviceId
        ? {
            deviceId: {
              exact: videoDeviceId,
            },
          }
        : true,

      audio: audioDeviceId
        ? {
            deviceId: {
              exact: audioDeviceId,
            },
          }
        : true,
    };

    const cameraStream = await navigator.mediaDevices.getUserMedia(constraints);

    cameraStreamRef.current = cameraStream;

    return cameraStream;
  }, [videoDeviceId, audioDeviceId]);

  // =========================================================
  // Attach camera after interview UI mounts
  // =========================================================

  useEffect(() => {
    if (!interviewStarted) return;

    const video = cameraVideoRef.current;

    const stream = cameraStreamRef.current;

    if (!video || !stream) return;

    video.srcObject = stream;

    video.play().catch((error) => {
      console.error("Camera preview play error:", error);
    });
  }, [interviewStarted]);

  // =========================================================
  // Question Audio
  // =========================================================

const playQuestionAudio = useCallback(
  async (
    sessionUniqueId: string,
    questionUniqueId: string,
  ) => {
    try {
      console.log("Fetching question audio:", {
        sessionUniqueId,
        questionUniqueId,
      });

      setIsAudioLoading(true);
      setIsAISpeaking(false);
      setCanAnswer(false);

      const audio = audioRef.current;

      if (!audio) {
        throw new Error("Audio element is not available.");
      }

      // Stop previous audio
      audio.pause();
      audio.removeAttribute("src");
      audio.load();

      // Cleanup previous blob URL
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }

      // This returns a STRING blob URL now
      const audioUrl = await getQuestionAudio({
        sessionUniqueId,
        questionUniqueId,
      }).unwrap();

      console.log("Audio URL received:", audioUrl);

      if (!audioUrl) {
        throw new Error("Audio URL was not returned.");
      }

      audioUrlRef.current = audioUrl;

      audio.src = audioUrl;
      audio.load();

      await audio.play();

      console.log("Question audio playback started");
    } catch (error) {
      console.error("Question audio error:", error);

      setIsAISpeaking(false);
      setCanAnswer(true);

      toast.error(
        "Unable to play the question audio. You can read the question and continue.",
      );
    } finally {
      setIsAudioLoading(false);
    }
  },
  [getQuestionAudio],
);

  // =========================================================
  // Automatically play current question
  // =========================================================

  useEffect(() => {
    if (!interviewStarted) return;

    if (!session?.uniqueId) {
      console.log("Waiting for session uniqueId...");
      return;
    }

    if (!currentQuestion?.uniqueId) {
      console.log("Waiting for question uniqueId...");
      return;
    }

    console.log("Preparing question audio:", {
      session: session.uniqueId,
      question: currentQuestion.uniqueId,
    });

    const timer = window.setTimeout(() => {
      playQuestionAudio(session.uniqueId, currentQuestion.uniqueId);
    }, 700);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    interviewStarted,
    session?.uniqueId,
    currentQuestion?.uniqueId,
    playQuestionAudio,
  ]);

  // =========================================================
  // Start Interview
  // =========================================================

  const handleStartInterview = async () => {
    if (isStarting) return;

    try {
      setStartStatus("starting");

      // =============================================
      // 1. Start camera + microphone
      // =============================================

      await startCamera();

      // =============================================
      // 2. Create/resume interview session
      // =============================================

      const response = await createInterviewSession(unique_id).unwrap();

      console.log("Create interview response:", response);

      if (!response.success || !response.data) {
        throw new Error(response.message || "Unable to start interview.");
      }

      // =============================================
      // 3. Store session
      // =============================================

      setSession(response.data.session);

      // =============================================
      // 4. Store initial/current question
      //
      // IMPORTANT:
      // This was commented in your previous code.
      // Without this, audio API will never execute.
      // =============================================

      setCurrentQuestion(response.data.question);

      // =============================================
      // 5. Show interview page
      // =============================================

      setStartStatus("started");
    } catch (err) {
      console.error("Start interview error:", err);

      stopStreams();

      setStartStatus("error");

      const apiError = err as {
        data?: {
          message?: string;
        };

        message?: string;

        name?: string;
      };

      if (apiError?.name === "NotAllowedError") {
        toast.error("Camera and microphone permission is required.");

        return;
      }

      toast.error(
        apiError?.data?.message ||
          apiError?.message ||
          "Unable to start interview.",
      );
    }
  };

  // =========================================================
  // Interview Timer
  // =========================================================

  useEffect(() => {
    if (!interviewStarted || !session?.startedAt) {
      return;
    }

    const updateTimer = () => {
      const startedAt = new Date(session.startedAt).getTime();

      const elapsed = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));

      setElapsedSeconds(elapsed);

      // =============================================
      // Internal interview expiration
      // =============================================

      if (session.endsAt) {
        const endsAt = new Date(session.endsAt).getTime();

        if (Date.now() >= endsAt) {
          // We'll handle this later.
          //
          // Don't expose remaining interview time
          // to the candidate.
          //
          // Later:
          // - mark interview as expired
          // - allow current answer to finish
          // - submit
          // - complete interview
        }
      }
    };

    updateTimer();

    const interval = window.setInterval(updateTimer, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [interviewStarted, session?.startedAt, session?.endsAt]);

  // =========================================================
  // Invitation Guard
  // =========================================================

  useEffect(() => {
    if (!jobDetail?.data?.invitationDetail) {
      return;
    }

    const { expiry_date, status } = jobDetail.data.invitationDetail;

    if (expiry_date && new Date(expiry_date) < new Date()) {
      router.push(`/candidate/interview/${unique_id}/expired`);

      return;
    }

    if (Number(status) > 1) {
      router.push(`/candidate/interview/${unique_id}/thankyou`);
    }
  }, [jobDetail, router, unique_id]);

  // =========================================================
  // Job detail API error
  // =========================================================

  useEffect(() => {
    if (!isError || !error) return;

    if ("data" in error && error.data) {
      const apiError = error.data as {
        message?: string;
      };

      if (apiError.message) {
        toast.error(apiError.message);
      }
    }

    router.push(`/candidate/interview/${unique_id}/expired`);
  }, [isError, error, router, unique_id]);

  // =========================================================
  // Format elapsed interview time
  // =========================================================

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor((seconds % 3600) / 60);

    const secs = seconds % 60;

    if (hours > 0) {
      return [hours, minutes, secs]
        .map((value) => String(value).padStart(2, "0"))
        .join(":");
    }

    return [minutes, secs]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  };

  // =========================================================
  // Loading
  // =========================================================

  if (isJobDetailLoading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <FaSpinner className="size-8 animate-spin" />
      </div>
    );
  }

  // =========================================================
  // Start Interview Screen
  //
  // Screen sharing/fullscreen intentionally removed for now.
  // =========================================================

  if (!interviewStarted) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="border-b bg-white">
          <div className="container flex min-h-16 items-center">
            <div>
              <h1 className="text-base font-semibold text-gray-950">
                {jobTitle}
              </h1>

              {companyName && (
                <p className="mt-1 text-xs text-gray-500">{companyName}</p>
              )}
            </div>
          </div>
        </header>

        <main className="container grid min-h-[calc(100vh-65px)] place-items-center py-10">
          <div className="w-full max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
            {/* Icon */}

            <div
              className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/10 text-2xl text-primary"
              style={
                themeColor
                  ? {
                      color: themeColor,
                      backgroundColor: `${themeColor}15`,
                    }
                  : undefined
              }
            >
              <FaMicrophone />
            </div>

            {/* Heading */}

            <h1 className="mt-6 text-2xl font-semibold text-gray-950">
              Ready to start your interview?
            </h1>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500">
              Your camera and microphone will remain active during the
              interview.
            </p>

            {/* Information */}

            <div className="mt-6 rounded-xl bg-gray-50 p-4 text-left">
              <p className="text-sm font-medium text-gray-800">
                During your interview:
              </p>

              <ul className="mt-3 space-y-2 text-sm text-gray-500">
                <li>• Listen carefully while the AI asks each question.</li>

                <li>
                  • The Answer Now button will become available after the AI
                  finishes speaking.
                </li>

                <li>• Keep your camera and microphone enabled.</li>

                <li>• Questions may adapt based on your answers.</li>
              </ul>
            </div>

            {/* Start */}

            <Button
              type="button"
              size="lg"
              disabled={isStarting}
              onClick={handleStartInterview}
              className="mt-7 w-full rounded-full"
              style={
                themeColor
                  ? {
                      backgroundColor: themeColor,
                    }
                  : undefined
              }
            >
              {isStarting ? (
                <>
                  <FaSpinner className="animate-spin" />
                  Starting Interview...
                </>
              ) : (
                <>
                  <FaMicrophone />
                  Start Interview
                </>
              )}
            </Button>

            {startStatus === "error" && (
              <p className="mt-4 text-sm text-red-500">
                Unable to start the interview. Please try again.
              </p>
            )}
          </div>
        </main>
      </div>
    );
  }

  // =========================================================
  // Interview
  // =========================================================

  return (
    <div className="min-h-screen bg-gray-50">
      {/* =====================================================
          Hidden audio player
          ===================================================== */}

      <audio
        ref={audioRef}
        hidden
        preload="auto"
        onLoadStart={() => {
          console.log("Question audio loading...");
        }}
        onLoadedData={() => {
          console.log("Question audio loaded");
        }}
        onCanPlay={() => {
          console.log("Question audio can play");
        }}
        onPlay={() => {
          console.log("Question audio playing");

          setIsAISpeaking(true);
          setCanAnswer(false);
        }}
        onEnded={() => {
          console.log("Question audio ended");

          setIsAISpeaking(false);
          setCanAnswer(true);
        }}
        onError={(event) => {
          console.error("HTML audio element error:", event);

          setIsAISpeaking(false);
          setIsAudioLoading(false);

          // Allow candidate to continue even if audio fails
          setCanAnswer(true);

          toast.error("Unable to play question audio.");
        }}
      />

      {/* =====================================================
          Header
          ===================================================== */}

      <header className="border-b bg-white">
        <div className="container flex min-h-16 items-center justify-between gap-5 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-gray-950">
              {jobTitle}
            </h1>

            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
              {companyName && (
                <span className="flex items-center gap-1.5">
                  <FaBuilding />

                  {companyName}
                </span>
              )}

              <span className="flex items-center gap-1.5">
                <FaBriefcase />
                AI Interview
              </span>
            </div>
          </div>

          <Button type="button" variant="destructive" className="rounded-full">
            <FaPhoneSlash />
            End Interview
          </Button>
        </div>
      </header>

      {/* =====================================================
          Main
          ===================================================== */}

      <main className="container py-6 lg:py-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* =================================================
              LEFT
              ================================================= */}

          <section className="flex min-h-150 flex-col rounded-2xl border bg-white shadow-sm">
            {/* Header */}

            <div className="border-b px-6 py-4 sm:px-8">
              <div className="flex items-center gap-2">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-400 opacity-75" />

                  <span className="relative inline-flex size-2 rounded-full bg-green-500" />
                </span>

                <span className="text-sm font-semibold text-gray-900">
                  AI Interview
                </span>
              </div>
            </div>

            {/* Content */}

            <div className="flex grow p-5 sm:p-6">
              <div className="grid w-full gap-8 lg:grid-cols-[240px_1fr]">
                {/* =============================================
                    AI Interviewer
                    ============================================= */}

                <div className="flex flex-col items-center justify-center rounded-2xl border bg-gray-50 p-6 text-center">
                  {/* Voice circle */}

                  <div className="relative mb-5 flex size-20 items-center justify-center">
                    {isAISpeaking && (
                      <span className="absolute size-20 animate-ping rounded-full bg-primary/10" />
                    )}

                    <span className="absolute size-16 rounded-full bg-primary/10" />

                    <div className="relative z-10 flex size-14 items-center justify-center rounded-full bg-primary text-xl text-white shadow-sm">
                      {isAudioLoading ? (
                        <FaSpinner className="animate-spin" />
                      ) : (
                        <FaVolumeHigh />
                      )}
                    </div>
                  </div>

                  <h3 className="text-sm font-semibold text-gray-900">
                    AI Interviewer
                  </h3>

                  {/* AI status */}

                  <p className="mt-1 text-xs text-gray-500">
                    {isAudioLoading
                      ? "Preparing question..."
                      : isAISpeaking
                        ? "AI is speaking"
                        : canAnswer
                          ? "Waiting for your answer"
                          : "Preparing..."}
                  </p>

                  {/* Waveform */}

                  {isAISpeaking && (
                    <>
                      <div className="mt-5 flex h-8 items-center justify-center gap-1">
                        <span className="h-2 w-1 animate-pulse rounded-full bg-primary" />

                        <span className="h-5 w-1 animate-pulse rounded-full bg-primary" />

                        <span className="h-3 w-1 animate-pulse rounded-full bg-primary" />

                        <span className="h-7 w-1 animate-pulse rounded-full bg-primary" />

                        <span className="h-4 w-1 animate-pulse rounded-full bg-primary" />

                        <span className="h-6 w-1 animate-pulse rounded-full bg-primary" />

                        <span className="h-3 w-1 animate-pulse rounded-full bg-primary" />

                        <span className="h-5 w-1 animate-pulse rounded-full bg-primary" />
                      </div>

                      <div className="mt-4 flex items-center gap-2 text-xs font-medium text-primary">
                        <FaVolumeHigh />
                        Speaking...
                      </div>
                    </>
                  )}
                </div>

                {/* =============================================
                    Question
                    ============================================= */}

                <div className="flex min-w-0 flex-col justify-center lg:border-l lg:pl-8">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Question{" "}
                    {currentQuestion?.sequence ? currentQuestion.sequence : ""}
                  </p>

                  <h2 className="max-w-3xl text-2xl font-medium leading-relaxed tracking-tight text-gray-950">
                    {currentQuestion?.text || "Preparing your interview..."}
                  </h2>

                  <p className="mt-4 max-w-2xl text-sm leading-6 text-gray-500">
                    {isAISpeaking
                      ? "Listen carefully to the complete question."
                      : canAnswer
                        ? "You can start answering whenever you're ready."
                        : "The AI is preparing your question."}
                  </p>

                  {/* Answer */}

                  <div className="mt-7">
                    <Button
                      type="button"
                      size="lg"
                      disabled={!canAnswer || isAISpeaking || isAudioLoading}
                      className="rounded-full px-7"
                    >
                      {isAudioLoading ? (
                        <>
                          <FaSpinner className="animate-spin" />
                          Preparing...
                        </>
                      ) : isAISpeaking ? (
                        <>
                          <FaVolumeHigh />
                          Listen to Question
                        </>
                      ) : (
                        <>
                          <FaMicrophone />
                          Answer Now
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* =================================================
              RIGHT
              ================================================= */}

          <aside className="space-y-5">
            {/* ===============================================
                Camera
                =============================================== */}

            <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sm font-semibold text-gray-900">
                  Your camera
                </span>

                <span className="flex items-center gap-1.5 text-xs font-medium text-green-600">
                  <FaCircle className="size-2" />
                  Live
                </span>
              </div>

              <div className="relative aspect-video bg-gray-950">
                <video
                  ref={cameraVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="size-full object-cover"
                  style={{
                    transform: "scaleX(-1)",
                  }}
                />

                <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  <span className="size-2 rounded-full bg-red-500" />
                  REC
                </div>
              </div>

              <div className="flex items-center gap-2 px-4 py-3 text-xs text-green-600">
                <FaMicrophone />
                Microphone active
              </div>
            </div>

            {/* ===============================================
                Interview Timer
                =============================================== */}

            <div className="rounded-2xl border bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    Interview time
                  </p>

                  <p className="mt-1 text-xs text-gray-500">Time elapsed</p>
                </div>

                <div className="flex size-9 items-center justify-center rounded-full bg-gray-100">
                  <FaClock className="text-sm text-gray-500" />
                </div>
              </div>

              <div className="my-5">
                <span className="font-mono text-4xl font-semibold tracking-tight text-gray-950">
                  {formatTime(elapsedSeconds)}
                </span>
              </div>
            </div>

            {/* ===============================================
                Note
                =============================================== */}

            <div className="rounded-xl border bg-gray-50 p-4">
              <p className="text-xs leading-5 text-gray-500">
                Keep your camera and microphone enabled during the interview.
                Questions may adapt based on your responses.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default Record;
