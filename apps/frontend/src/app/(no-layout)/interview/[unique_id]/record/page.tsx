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
    <section className="bg-gray-50 py-10 lg:py-20 min-h-screen items-center flex">
      <div className="container">
        <div className="bg-white rounded-lg shadow-2xl p-5 sm:p-10">
          {isJobDetailLoading ? (
            <InvitationShimmer />
          ) : (
            <>
              {/* Logo */}
              <div className="mb-5 md:mb-10 flex">
                <Image
                  src={
                    jobDetail?.data?.jobDetail?.theme?.logo ||
                    "/images/logo.svg"
                  }
                  width={200}
                  height={60}
                  alt="Logo"
                  priority
                  className="h-15 w-auto object-contain"
                  sizes="(max-width: 768px) 100px, 200px"
                />
              </div>

              <div className="flex flex-col gap-5 lg:gap-10 lg:grow md:flex-row">
                {/* ── Video column ── */}
                <div className="w-full md:w-1/2 shrink-0 relative">
                  {/* Question video */}
                  <div
                    className="w-full transition-transform aspect-3/2 ease-in duration-500 rounded-md overflow-hidden bg-gray-100 relative"
                    style={{
                      transformOrigin: "left",
                      transform: isQuestionVideoEnded
                        ? "perspective(800px) translateY(-30px) rotateY(10deg) scale(0.9)"
                        : "none",
                    }}
                  >
                    <video
                      ref={questionVideoRef}
                      className="w-full h-full block border-none object-cover"
                      onEnded={handleQuestionVideoEnd}
                      playsInline
                      preload="auto"
                    />
                    <div
                      className={`bg-black w-full h-full transition-opacity absolute inset-0 pointer-events-none ${
                        isQuestionVideoEnded ? "opacity-30" : "opacity-0"
                      }`}
                    />
                  </div>

                  {/* Answer preview — slides in after question video ends */}
                  <div
                    className={`aspect-3/2 transition-all ease-in duration-500 rounded-md overflow-hidden bg-gray-100 absolute bottom-0 right-0 z-20 ${
                      isQuestionVideoEnded ? "block" : "hidden"
                    }`}
                    style={{ width: "80%" }}
                  >
                    <video
                      ref={answerVideoRef}
                      className="w-full h-full object-cover"
                      style={{ transform: "scaleX(-1)" }}
                      autoPlay
                      playsInline
                      muted
                    />

                    {/* Uploading overlay */}
                    {isSubmitting && (
                      <div className="bg-black/40 w-full h-full absolute inset-0 grid place-items-center z-30">
                        <Loader
                          loaderText="Uploading..."
                          loaderClass="text-white"
                        />
                      </div>
                    )}

                    {/* REC badge */}
                    {isRecording && (
                      <>
                        <div className="absolute bottom-3 left-3 z-10 flex gap-2">
                          <div className="bg-black text-white px-2 py-1 text-xs rounded-md flex gap-1 items-center">
                            <span className="w-2 h-2 bg-destructive inline-block rounded-full animate-pulse" />
                            REC
                          </div>
                          <Badge className="bg-black text-white hover:bg-black">
                            {formatSecondsToMMSS(recordingTime)}
                          </Badge>
                        </div>
                        <div className="absolute bottom-3 right-3 z-10">
                          <Badge
                            className={
                              isLowTime
                                ? "bg-destructive ... animate-pulse"
                                : "bg-black ..."
                            }
                          >
                            {formatSecondsToMMSS(timeLeft)}
                          </Badge>
                        </div>
                      </>
                    )}

                    {/* Thinking overlay */}
                    {showThinkingOverlay && (
                      <div className="bg-black/50 w-full h-full absolute inset-0 grid place-items-center z-10">
                        <div className="text-white font-semibold text-center">
                          <span className="block text-xl">
                            Think about your answer...
                          </span>
                          <span className="text-5xl block mt-2">
                            {thinkingLeft}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Pre-recording countdown overlay (after Answer Now click) */}
                    {showPreRecordingOverlay && (
                      <div className="bg-black/50 w-full h-full absolute inset-0 grid place-items-center z-10">
                        <div className="text-white font-semibold text-center">
                          <span className="block text-xl">
                            Recording starts in
                          </span>
                          <span className="text-5xl block mt-2">
                            {countdownValue}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Info + controls column ── */}
                <div className="md:grow flex flex-col">
                  {/* Question counter + retakes */}
                  <div className="flex gap-3 mb-3 md:mb-6 items-center">
                    <div className="grow">
                      <h6 className="font-semibold">
                        Question{" "}
                        {currentQuestionIndex !== null
                          ? currentQuestionIndex + 1
                          : 0}{" "}
                        of {questions.length}
                      </h6>
                    </div>
                    {currentRetake?.retakes != "0" && (
                      <div className="shrink-0">
                        <Badge variant="secondary">
                          {currentRetake?.retakes === "unlimited"
                            ? "Unlimited Retakes"
                            : `${currentRetake?.retakes ?? 0} Retakes left`}
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* Question text */}
                  <div>
                    <h5 className="font-semibold mb-2">
                      {currentQuestion?.question}
                    </h5>
                    <p className="text-gray-600">
                      {currentQuestion?.question_explanation}
                    </p>
                  </div>

                  {/* ── Action buttons ── */}
                  <div className="pt-6 flex flex-wrap gap-3 items-center">
                    {/*
                      Change 1: "Start Now" — only visible on very first load,
                      disappears permanently after the first click.
                    */}
                    {!hasStarted && (
                      <Button
                        onClick={handleStartInterview}
                        className="rounded-full transition-opacity hover:opacity-90"
                        size="lg"
                        style={
                          themeColor
                            ? { backgroundColor: themeColor }
                            : undefined
                        }
                      >
                        Start Now
                      </Button>
                    )}

                    {/*
                      Change 2: "Answer Now" — visible during thinking phase
                      (after question video ends), hidden once clicked.
                    */}
                    {hasStarted &&
                      isQuestionVideoEnded &&
                      isThinking &&
                      !answerNowClicked && (
                        <Button
                          onClick={handleAnswerNow}
                          className="rounded-full transition-opacity hover:opacity-90"
                          size="lg"
                          variant="outline"
                          style={
                            themeColor
                              ? { borderColor: themeColor, color: themeColor }
                              : undefined
                          }
                        >
                          Answer Now
                        </Button>
                      )}

                    {/*
                      Change 2 + 3: "Submit Answer" — appears once Answer Now is
                      clicked (or recording starts naturally), disabled for 3 s.
                    */}
                    {(isRecording || (answerNowClicked && !isThinking)) && (
                      <Button
                        onClick={stopAndSubmit}
                        className="rounded-full transition-opacity hover:opacity-90"
                        size="lg"
                        disabled={actionsDisabled}
                        style={
                          themeColor
                            ? { backgroundColor: themeColor }
                            : undefined
                        }
                      >
                        {isSubmitting ? "Submitting..." : "Submit Answer"}
                      </Button>
                    )}

                    {/*
                      Change 2 + 4: "Retake" — appears alongside Submit Answer,
                      disabled for the same 3 s window.
                    */}
                    {(isRecording || (answerNowClicked && !isThinking)) &&
                      currentRetake &&
                      (currentRetake.retakes === "unlimited" ||
                        Number(currentRetake.retakes) > 0) && (
                        <Button
                          variant="outline"
                          className="rounded-full"
                          size="lg"
                          type="button"
                          disabled={actionsDisabled}
                          onClick={handleDecreaseRetake}
                        >
                          <FaUndoAlt className="mr-1" />
                          Retake{" "}
                          {currentRetake.retakes !== "unlimited" && (
                            <span>({currentRetake.retakes} left)</span>
                          )}
                        </Button>
                      )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default Record;
