"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { AppDispatch } from "@/store/store";
import { formatSecondsToHHMMSS, formatSecondsToMMSS } from "@/utils/common";
import { FaUndoAlt } from "react-icons/fa";
import { toast } from "react-toastify";
import {
  useDecreaseRetakeMutation,
  useGetCandidateInviteJobDetailQuery,
  useSaveAttemptMutation,
} from "@/services/candidate";
import { selectedDevices } from "@/store/reducers/common";
import { Question } from "@/types/job";
import Hls from "hls.js";
import InvitationShimmer from "@/components/elements/InvitationShimmer";
import { useCandidateRecorder } from "@/hooks/useCandidateRecorder";
import Loader from "@/components/ui/loader";
import { useDispatch } from "react-redux";
import { candidateApi } from "@/services/candidate";
import {
  FaBriefcase,
  FaBuilding,
  FaCircle,
  FaClock,
  FaMicrophone,
  FaPhoneSlash,
  FaVolumeHigh,
} from "react-icons/fa6";

interface RecordProps {
  params: Promise<{ unique_id: string }>;
}

const Record: React.FC<RecordProps> = ({ params }) => {
  const router = useRouter();
  const resolvedParams = React.use(params);
  const unique_id = resolvedParams?.unique_id;
  const dispatch = useDispatch<AppDispatch>();

  const {
    data: jobDetail,
    isLoading: isJobDetailLoading,
    isError,
    error,
  } = useGetCandidateInviteJobDetailQuery(Number(unique_id));

  const questionVideoRef = useRef<HTMLVideoElement>(null);
  const answerVideoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const { videoDeviceId, audioDeviceId } = useSelector(selectedDevices);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<
    number | null
  >(null);

  // Change 1: track whether the very first "Start Now" click has happened
  const [hasStarted, setHasStarted] = useState(false);

  // Whether the question video has finished playing
  const [isQuestionVideoEnded, setIsQuestionVideoEnded] = useState(false);

  // Uploading state for UI feedback
  const [isUploading, setIsUploading] = useState(false);

  // Change 2: track whether "Answer Now" was clicked so we can hide it
  // and show Submit/Retake in a disabled state until the 3s countdown ends
  const [answerNowClicked, setAnswerNowClicked] = useState(false);
  const [postAnswerCountdown, setPostAnswerCountdown] = useState<number | null>(
    null,
  );
  const postAnswerTimerRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );

  const questions = jobDetail?.data?.jobDetail?.job_questions ?? [];
  const themeColor = jobDetail?.data?.jobDetail?.theme?.theme_color;
  const [saveAttempt] = useSaveAttemptMutation();
  const [decreaseRetake] = useDecreaseRetakeMutation();

  const {
    stream,
    status,
    thinkingLeft,
    manualCountdown,
    recordingTime,
    setAudioDevice,
    setVideoDevice,
    startInterviewFlow,
    triggerManualAnswerNow,
    handleSubmit: stopAndSubmit,
    cleanup,
    resetInterviewState,
  } = useCandidateRecorder();

  // ─── Derive current question ───────────────────────────────────────────────
  const currentQuestion: Question | null = React.useMemo(() => {
    if (currentQuestionIndex === null) return null;
    return questions[currentQuestionIndex] ?? null;
  }, [questions, currentQuestionIndex]);

  const currentRetake = jobDetail?.data?.retakesLeft?.find(
    (v) => v.question_id === currentQuestion?.id,
  );

  // ─── Set first unattempted question on data load ───────────────────────────
  useEffect(() => {
    if (!questions.length) return;
    const attempted = jobDetail?.data?.attemptedQuestions ?? [];
    const index = questions.findIndex((q) => !attempted.includes(q.id));
    setCurrentQuestionIndex(index === -1 ? null : index);
  }, [jobDetail]);

  // ─── Load question video via HLS whenever question index changes ───────────
  useEffect(() => {
    if (!jobDetail || currentQuestionIndex === null) return;
    const video = questionVideoRef.current;
    if (!video) return;

    const streamLink =
      questions[currentQuestionIndex]?.video?.cloudinary_stream_url;

    // Reset per-question UI state
    setIsQuestionVideoEnded(false);
    setAnswerNowClicked(false);
    setPostAnswerCountdown(null);

    // Clear any lingering post-answer countdown
    if (postAnswerTimerRef.current) {
      clearInterval(postAnswerTimerRef.current);
      postAnswerTimerRef.current = null;
    }

    if (!streamLink) return;

    // Destroy previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    video.pause();
    video.removeAttribute("src");
    video.load();

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = streamLink;
    } else if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(streamLink);
      hls.attachMedia(video);
      hlsRef.current = hls;
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [jobDetail, currentQuestionIndex]);

  // ─── Wire live camera stream to answer preview element ────────────────────
  useEffect(() => {
    if (answerVideoRef.current && stream) {
      answerVideoRef.current.srcObject = stream;
    }
  }, [stream]);

  // ─── Cleanup recorder on page unmount ─────────────────────────────────────
  useEffect(() => {
    return () => {
      cleanup();
      if (postAnswerTimerRef.current) {
        clearInterval(postAnswerTimerRef.current);
      }
    };
  }, [cleanup]);

  // ─── Upload answer blob then auto-advance to next question (Change 3) ──────
  const handleUploadVideo = useCallback(
    async (blob: Blob) => {
      if (!currentQuestion) return;

      const VN = `answer-${unique_id}_${currentQuestion.id}.webm`;
      const formData = new FormData();
      formData.append(
        "answer_video",
        new File([blob], VN, { type: blob.type }),
      );
      formData.append(
        "invite_id",
        String(jobDetail?.data?.invitationDetail?.id ?? ""),
      );
      formData.append("question_id", String(currentQuestion.id));
      formData.append(
        "question_video_id",
        String(currentQuestion.video?.id ?? ""),
      );
      formData.append("question", currentQuestion.question);
      formData.append(
        "question_explanation",
        currentQuestion.question_explanation,
      );

      setIsUploading(true);
      try {
        const res = await saveAttempt(formData).unwrap();
        if (res?.success) {
          const nextIndex =
            currentQuestionIndex !== null ? currentQuestionIndex + 1 : null;

          if (nextIndex !== null && nextIndex < questions.length) {
            // Change 3: advance index — the HLS effect will load the new video,
            // then autoPlayAndRunFlow will fire via the effect below
            setCurrentQuestionIndex(nextIndex);
          } else {
            cleanup();
            router.push(`/interview/${unique_id}/thankyou`);
          }
        }
      } catch (err) {
        console.error("Upload failed:", err);
        toast.error("Failed to upload answer. Please try again.");
      } finally {
        setIsUploading(false);
      }
    },
    [
      currentQuestion,
      currentQuestionIndex,
      questions.length,
      unique_id,
      cleanup,
      router,
    ],
  );

  // ─── Internal helper: play question video + start recorder flow ───────────
  const playQuestionAndStartFlow = useCallback(async () => {
    const video = questionVideoRef.current;
    if (!video) return;

    try {
      video.muted = false;
      await video.play();
    } catch {
      video.muted = true;
      await video.play();
    }
  }, []);

  // ─── Change 3: after index advances (upload done) auto-play new question ──
  // hasStarted is true from the first click onwards, so every subsequent
  // question plays automatically without needing another "Start Now".
  useEffect(() => {
    if (!hasStarted) return;
    if (currentQuestionIndex === null) return;
    if (!jobDetail) return;

    // Small delay so HLS has time to attach
    const t = setTimeout(() => {
      playQuestionAndStartFlow();
    }, 500);

    return () => clearTimeout(t);
  }, [currentQuestionIndex, hasStarted, jobDetail]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Question video ended: open stream + start thinking countdown ─────────
  const handleQuestionVideoEnd = useCallback(async () => {
    setIsQuestionVideoEnded(true);

    if (audioDeviceId) setAudioDevice(audioDeviceId);
    if (videoDeviceId) setVideoDevice(videoDeviceId);

    await startInterviewFlow({
      thinkingTime:
        Number(jobDetail?.data?.jobDetail?.candidate_thinking_time) || 5,
      maxRecordingTime:
        Number(jobDetail?.data?.jobDetail?.candidate_max_ans_time) || 60,
      onSubmit: handleUploadVideo,
    });
  }, [
    audioDeviceId,
    videoDeviceId,
    setAudioDevice,
    setVideoDevice,
    startInterviewFlow,
    jobDetail,
    handleUploadVideo,
  ]);

  // ─── Change 1: first "Start Now" click ────────────────────────────────────
  const handleStartInterview = async () => {
    setHasStarted(true);
    await playQuestionAndStartFlow();
  };

  // ─── Change 2: "Answer Now" click ─────────────────────────────────────────
  // Hide Answer Now, show disabled Submit+Retake, enable them after 3 s
  const handleAnswerNow = useCallback(() => {
    setAnswerNowClicked(true);
    setPostAnswerCountdown(3);

    triggerManualAnswerNow();

    let remaining = 3;
    postAnswerTimerRef.current = setInterval(() => {
      remaining -= 1;
      setPostAnswerCountdown(remaining);
      if (remaining <= 0) {
        clearInterval(postAnswerTimerRef.current!);
        postAnswerTimerRef.current = null;
        setPostAnswerCountdown(null);
      }
    }, 1000);
  }, [triggerManualAnswerNow]);

  // ─── Change 4: Retake ──────────────────────────────────────────────────────
  const handleDecreaseRetake = useCallback(async () => {
    if (!jobDetail?.data?.invitationDetail?.id || !currentQuestion?.id) return;

    const resetAndReplay = async () => {
      resetInterviewState();

      if (postAnswerTimerRef.current) {
        clearInterval(postAnswerTimerRef.current);
        postAnswerTimerRef.current = null;
      }
      setAnswerNowClicked(false);
      setPostAnswerCountdown(null);
      setIsQuestionVideoEnded(false);

      // Replay the same question video — flow will restart on `onEnded`
      const video = questionVideoRef.current;
      if (video) {
        video.pause();
        video.currentTime = 0;
        video.muted = false;

        await video.play().catch(async () => {
          video.muted = true;
          await video.play();
        });
      }
    };

    if (currentRetake?.retakes === "unlimited") {
      await resetAndReplay();
      return;
    }

    const body = {
      invite_id: jobDetail.data.invitationDetail.id,
      question_id: currentQuestion.id,
    };

    try {
      const res = await decreaseRetake(body).unwrap();
      if (res?.success) {
        dispatch(
          candidateApi.util.updateQueryData(
            "getCandidateInviteJobDetail",
            Number(unique_id),
            (draft) => {
              const updatedRetakes = res?.data?.retakes;
              const updatedQuestionId = res?.data?.question_id;
              if (
                !draft.data ||
                updatedRetakes === undefined ||
                updatedQuestionId === undefined
              )
                return;
              draft.data.retakesLeft?.forEach((item) => {
                if (Number(item.question_id) === Number(updatedQuestionId)) {
                  item.retakes = updatedRetakes;
                }
              });
            },
          ),
        );
        await resetAndReplay();
      } else {
        throw new Error(res?.message);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Something went wrong!");
    }
  }, [
    jobDetail,
    currentQuestion,
    currentRetake,
    decreaseRetake,
    resetInterviewState,
    unique_id,
    dispatch,
  ]);

  // ─── Derived UI states ─────────────────────────────────────────────────────
  const isThinking = status === "thinking";
  const isManualCountdown = status === "manual-countdown";
  const isRecording = status === "recording";
  const isSubmitting = status === "submitting" || isUploading;

  // Thinking countdown overlay (on answer video panel)
  const showThinkingOverlay =
    isThinking && thinkingLeft > 0 && !answerNowClicked;

  // 3-second pre-recording countdown shown after "Answer Now" is clicked
  const showPreRecordingOverlay =
    (isManualCountdown && manualCountdown !== null) ||
    (answerNowClicked && postAnswerCountdown !== null);

  const countdownValue =
    isManualCountdown && manualCountdown !== null
      ? manualCountdown
      : (postAnswerCountdown ?? thinkingLeft);

  // Submit/Retake are disabled until the 3 s post-answer countdown clears
  const actionsDisabled = isSubmitting || postAnswerCountdown !== null;

  // ─── Redirect guards ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!jobDetail || !jobDetail?.data?.invitationDetail) return;
    const { expiry_date, status } = jobDetail.data.invitationDetail;
    if (expiry_date && new Date(expiry_date) < new Date()) {
      router.push(`/interview/${unique_id}/expired`);
      return;
    }
    if (Number(status) > 1) {
      router.push(`/interview/${unique_id}/thankyou`);
    }
  }, [jobDetail, router, unique_id]);

  useEffect(() => {
    if (!isError || !error) return;
    if ("data" in error && error.data) {
      const err = error.data as { message?: string };
      if (err?.message) toast.error(err.message);
    }
    router.push(`/interview/${unique_id}/expired`);
  }, [isError, error, router, unique_id]);

  const maxAnswerTime =
    Number(jobDetail?.data?.jobDetail?.candidate_max_ans_time) || 60;
  const timeLeft = Math.max(0, maxAnswerTime - recordingTime);
  const isLowTime = timeLeft <= 10;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container flex min-h-16 items-center justify-between gap-5 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-gray-950">
              Next.js Developer
            </h1>

            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <FaBuilding />
                Candenix
              </span>

              <span className="flex items-center gap-1.5">
                <FaBriefcase />
                Full Time
              </span>
            </div>
          </div>

          <Button type="button" variant="destructive" className="rounded-full">
            <FaPhoneSlash />
            End Interview
          </Button>
        </div>
      </header>

      {/* Main */}
      <main className="container py-6 lg:py-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* ============================================ */}
          {/* LEFT — AI Interview */}
          {/* ============================================ */}

          <section className="flex min-h-[600px] flex-col rounded-2xl border bg-white shadow-sm">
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

            {/* Interview content */}
            <div className="flex grow p-5 sm:p-6">
              <div className="grid w-full gap-8 lg:grid-cols-[240px_1fr]">
                {/* ====================================== */}
                {/* LEFT — AI Interviewer */}
                {/* ====================================== */}

                <div className="flex flex-col items-center justify-center rounded-2xl border bg-gray-50 p-6 text-center">
                  {/* AI Voice Circle */}

                  <div className="relative mb-5 flex size-20 items-center justify-center">
                    {/* Pulse */}
                    <span className="absolute size-20 animate-ping rounded-full bg-primary/10" />

                    <span className="absolute size-16 rounded-full bg-primary/10" />

                    {/* Icon */}
                    <div className="relative z-10 flex size-14 items-center justify-center rounded-full bg-primary text-xl text-white shadow-sm">
                      <FaVolumeHigh />
                    </div>
                  </div>

                  <h3 className="text-sm font-semibold text-gray-900">
                    AI Interviewer
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">AI is speaking</p>

                  {/* Voice waveform */}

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
                </div>

                {/* ====================================== */}
                {/* RIGHT — Question */}
                {/* ====================================== */}

                <div className="flex min-w-0 flex-col lg:border-l lg:pl-8">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Question
                  </p>

                  <h2 className="max-w-3xl text-2xl font-medium leading-relaxed tracking-tight text-gray-950 sm:leading-relaxed">
                    Can you explain how server-side rendering works in Next.js
                    and when you would choose it over client-side rendering?
                  </h2>

                  <p className="mt-4 max-w-2xl text-sm leading-6 text-gray-500">
                    Listen to the complete question. You can start answering
                    whenever you're ready.
                  </p>

                  {/* Answer Now */}

                  <div className="mt-7">
                    <Button size="lg" className="rounded-full px-7">
                      <FaMicrophone />
                      Answer Now
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ============================================ */}
          {/* RIGHT */}
          {/* ============================================ */}

          <aside className="space-y-5">
            {/* Candidate Camera */}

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
                  autoPlay
                  muted
                  playsInline
                  className="size-full object-cover"
                  style={{
                    transform: "scaleX(-1)",
                  }}
                />

                {/* Recording indicator */}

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

            {/* ========================================== */}
            {/* Timer */}
            {/* ========================================== */}

            <div className="rounded-2xl border bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    Answer time
                  </p>

                  <p className="mt-1 text-xs text-gray-500">Time remaining</p>
                </div>

                <div className="flex size-9 items-center justify-center rounded-full bg-gray-100">
                  <FaClock className="text-sm text-gray-500" />
                </div>
              </div>

              <div className="my-5">
                <span className="font-mono text-4xl font-semibold tracking-tight text-gray-950">
                  01:42
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full w-[70%] rounded-full bg-primary transition-all" />
              </div>
            </div>

            {/* ========================================== */}
            {/* Interview note */}
            {/* ========================================== */}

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
