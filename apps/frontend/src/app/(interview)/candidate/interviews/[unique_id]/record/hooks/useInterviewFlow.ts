"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useInterview } from "./useInterview";
import { useQuestionAudio } from "./useQuestionAudio";
import { useCandidateRecorder } from "./useCandidateRecorder";
import {
  useCompleteInterviewMutation,
  useSubmitAnswerMutation,
} from "@/services/candidateInterview";
import { useSTT } from "./useSTT";
import { useElevenLabsSTT } from "./useElevenLabsSTT";
import { useCartesiaSTT } from "./useCartesiaSTT";
import { useRouter } from "next/navigation";
import { useInterviewChunkRecorder } from "./useInterviewChunkRecorder/useInterviewChunkRecorder";
import { useScreenShare } from "./useScreenShare";
import { toast } from "react-toastify";

interface UseInterviewFlowProps {
  uniqueId: string;

  videoDeviceId?: string | null;

  audioDeviceId?: string | null;
}

const OUTRO_COMPLETION_DELAY_MS = 1000;

export const useInterviewFlow = ({
  uniqueId,
  videoDeviceId,
  audioDeviceId,
}: UseInterviewFlowProps) => {
  const router = useRouter();
  /**
   * ------------------------------------------------------------------
   * Hooks
   * ------------------------------------------------------------------
   */

  const [completeInterviewApi] = useCompleteInterviewMutation();
  const [isEnding, setIsEnding] = useState(false);
  const endingRef = useRef(false);

  const interview = useInterview({
    uniqueId,
    videoDeviceId,
    audioDeviceId,
  });

  const endInterviewRef = useRef<
    (options?: { complete?: boolean; navigate?: boolean }) => Promise<void>
  >(async () => {});

  const screenShare = useScreenShare({
    onEnded: () => {
      toast.error("Screen sharing has stopped.");

      // Screen track already ended — still tear down cam/mic/recorders.
      void endInterviewRef.current({
        complete: false,
        navigate: false,
      });
    },
  });

  const audio = useQuestionAudio({
    onAudioEnded: async () => {
      if (
        !interview.pendingCompletion ||
        interview.currentQuestion?.type !== "outro" ||
        !interview.session?.uniqueId
      ) {
        return;
      }

      const sessionUniqueId = interview.session.uniqueId;

      await new Promise((resolve) =>
        setTimeout(resolve, OUTRO_COMPLETION_DELAY_MS),
      );

      try {
        await Promise.all([
          cameraChunkRecorder.stop(),
          screenChunkRecorder.stop(),
        ]);

        screenShare.stop();
        interview.stopStreams();

        await completeInterviewApi({
          sessionUniqueId,
        }).unwrap();
      } catch (error) {
        console.error(error);
      }

      interview.finishInterview();

      router.replace("/candidate/interviews/thank-you");
    },
  });

  const recorder = useCandidateRecorder({
    streamRef: interview.cameraStreamRef,
  });

  // ------------------------------------------------------------------
  // STT Hook (Cartesia / ElevenLabs)
  // ------------------------------------------------------------------
  // Option 1: Unified hook (uses ACTIVE_VOICE_PROVIDER from src/config/voice.config.ts)
  const stt = useSTT({
    sessionUniqueId: interview.session?.uniqueId ?? "",
    streamRef: interview.cameraStreamRef,
  });

  // Option 2: Direct manual switch (uncomment whichever you want):
  // const stt = useCartesiaSTT({
  //   sessionUniqueId: interview.session?.uniqueId ?? "",
  //   streamRef: interview.cameraStreamRef,
  // });
  // const stt = useElevenLabsSTT({
  //   sessionUniqueId: interview.session?.uniqueId ?? "",
  //   streamRef: interview.cameraStreamRef,
  // });

  const cameraChunkRecorder = useInterviewChunkRecorder({
    sessionUniqueId: interview.session?.uniqueId ?? "",
    mediaType: "camera",
    chunkDuration: 10000,
  });

  const screenChunkRecorder = useInterviewChunkRecorder({
    sessionUniqueId: interview.session?.uniqueId ?? "",
    mediaType: "screen",
    chunkDuration: 10000,
    videoBitsPerSecond: 800_000,
  });

  /**
   * ------------------------------------------------------------------
   * Local state
   * ------------------------------------------------------------------
   */

  const [submitAnswer, { isLoading: isSubmittingAnswer }] =
    useSubmitAnswerMutation();

  /**
   * ------------------------------------------------------------------
   * Interview
   * ------------------------------------------------------------------
   */

  const {
    interviewStarted,
    isStarting,
    isCompleted,
    outro,
    startStatus,

    session,
    currentQuestion,

    elapsedSeconds,

    cameraVideoRef,
    cameraStreamRef,

    beginStarting,
    startCamera,
    createSession,
    failStart,
    markInterviewStarted,
    stopInterview,

    setCurrentQuestion,
  } = interview;

  /**
   * ------------------------------------------------------------------
   * AI Audio
   * ------------------------------------------------------------------
   */

  const {
    audioRef,

    isAISpeaking,
    isAudioLoading,
    canAnswer,

    playCurrentQuestion,

    stopAudio,

    handleLoadStart,
    handleCanPlay,
    handlePlay,
    handleEnded,
    handleError,
  } = audio;

  /**
   * ------------------------------------------------------------------
   * Candidate Recorder
   * ------------------------------------------------------------------
   */

  const {
    status: recordingStatus,

    recordingTime,

    startAnswerRecording,
    stopAnswerRecording,

    reset: resetRecording,

    cleanup,
  } = recorder;

  /**
   * ------------------------------------------------------------------
   * Auto play question
   * ------------------------------------------------------------------
   */

  useEffect(() => {

    if (!interviewStarted) {
      return;
    }

    if (!session?.uniqueId) {
      return;
    }

    if (!currentQuestion?.uniqueId) {
      return;
    }

    playCurrentQuestion(session.uniqueId, currentQuestion.uniqueId);
  }, [
    interviewStarted,
    session?.uniqueId,
    currentQuestion?.uniqueId,
    playCurrentQuestion,
  ]);

  /**
   * ------------------------------------------------------------------
   * Start Interview
   * ------------------------------------------------------------------
   */

  const startInterview = useCallback(async () => {
    if (!beginStarting()) {
      return;
    }

    let cameraStream: MediaStream;

    try {
      cameraStream = await startCamera();
    } catch (error) {
      console.error(error);

      failStart(error);

      throw error;
    }

    let screenStream: MediaStream;

    try {
      screenStream = await screenShare.start();
    } catch (error) {
      console.error(error);

      screenShare.stop();

      const screenShareError =
        error instanceof Error
          ? error
          : new Error("Screen sharing is required.");

      failStart(
        screenShareError,
        screenShareError.name === "NotAllowedError"
          ? "Screen sharing is required."
          : screenShareError.message,
      );

      throw error;
    }

    let sessionData: Awaited<ReturnType<typeof createSession>>;

    try {
      sessionData = await createSession();
    } catch (error) {
      console.error(error);

      screenShare.stop();

      failStart(error);

      throw error;
    }

    try {
      const sessionUniqueId = sessionData.session.uniqueId;

      await cameraChunkRecorder.start(cameraStream, sessionUniqueId);
      await screenChunkRecorder.start(screenStream, sessionUniqueId);

      markInterviewStarted();

      return sessionData;
    } catch (error) {
      console.error(error);

      await Promise.all([
        cameraChunkRecorder.stop(),
        screenChunkRecorder.stop(),
      ]);

      screenShare.stop();

      failStart(error);

      throw error;
    }
  }, [
    beginStarting,
    startCamera,
    createSession,
    failStart,
    markInterviewStarted,
    cameraChunkRecorder,
    screenChunkRecorder,
    screenShare,
  ]);

  const submitRecordedAnswer = useCallback(
    async (
      activeSession: NonNullable<typeof session>,
      activeQuestion: NonNullable<typeof currentQuestion>,
    ) => {
      try {
        const payload = {
          questionUniqueId: activeQuestion.uniqueId,
          durationSeconds: recordingTime,
          transcript: finalTranscriptRef.current,
        };

        const response = await submitAnswer({
          sessionUniqueId: activeSession.uniqueId,
          body: payload,
        }).unwrap();

        if (!response.data) {
          throw new Error(response.message ?? "Unable to submit answer.");
        }

        if (!response.success && !response.data) {
          throw new Error(response.message ?? "Unable to submit answer.");
        }

        const data = response.data;

        if (data.completed) {
          if (data.question) {
            setCurrentQuestion(data.question);
          }

          interview.completeInterview(data.outro?.text ?? null);

          return;
        }

        interview.setSession(data.session);

        if (data.question) {
          setCurrentQuestion(data.question);
        }

        resetRecording();
        stt.reset();
      } catch (error) {
        console.error(error);
        resetRecording();
        stt.reset();
      }
    },
    [
      recordingTime,
      resetRecording,
      setCurrentQuestion,
      submitAnswer,
      interview,
    ],
  );

  /**
   * ------------------------------------------------------------------
   * Answer Button
   * ------------------------------------------------------------------
   */
  const finalTranscriptRef = useRef("");

  const handleAnswer = useCallback(async () => {
    if (isSubmittingAnswer) return;
    if (!session || !currentQuestion) return;

    if (recordingStatus === "recording") {
      const finalTranscript = await stt.stop();
      console.log("[Submit] transcript captured:", finalTranscript);

      finalTranscriptRef.current = finalTranscript;
      stopAnswerRecording();
      return;
    }

    const activeSession = session;
    const activeQuestion = currentQuestion;

    stt.reset();
    await stt.start();

    startAnswerRecording(async () => {
      await submitRecordedAnswer(activeSession, activeQuestion);
    });
  }, [
    isSubmittingAnswer,
    recordingStatus,
    session,
    currentQuestion,
    startAnswerRecording,
    stopAnswerRecording,
  ]);

  const cameraChunkRecorderRef = useRef(cameraChunkRecorder);
  cameraChunkRecorderRef.current = cameraChunkRecorder;

  const screenChunkRecorderRef = useRef(screenChunkRecorder);
  screenChunkRecorderRef.current = screenChunkRecorder;

  const screenShareRef = useRef(screenShare);
  screenShareRef.current = screenShare;

  const cleanupRef = useRef(cleanup);
  cleanupRef.current = cleanup;

  const resetRecordingRef = useRef(resetRecording);
  resetRecordingRef.current = resetRecording;

  const stopAudioRef = useRef(stopAudio);
  stopAudioRef.current = stopAudio;

  const stopInterviewRef = useRef(stopInterview);
  stopInterviewRef.current = stopInterview;

  const sttStopRef = useRef(stt.stop);
  sttStopRef.current = stt.stop;

  const sttResetRef = useRef(stt.reset);
  sttResetRef.current = stt.reset;

  const sessionUniqueIdRef = useRef(session?.uniqueId);
  sessionUniqueIdRef.current = session?.uniqueId;

  /**
   * ------------------------------------------------------------------
   * End / tear down
   * Stops cam, mic, screen, chunk uploaders, STT, and answer recorder.
   * ------------------------------------------------------------------
   */
  const endInterview = useCallback(
    async ({
      complete = true,
      navigate = true,
    }: {
      complete?: boolean;
      navigate?: boolean;
    } = {}) => {
      if (endingRef.current) {
        return;
      }

      endingRef.current = true;
      setIsEnding(true);

      const sessionUniqueId = sessionUniqueIdRef.current;

      stopAudioRef.current();
      resetRecordingRef.current();
      cleanupRef.current();

      try {
        await sttStopRef.current();
      } catch (error) {
        console.error(error);
      }

      sttResetRef.current();

      try {
        await Promise.all([
          cameraChunkRecorderRef.current.stop(),
          screenChunkRecorderRef.current.stop(),
        ]);
      } catch (error) {
        console.error(error);
      }

      screenShareRef.current.stop();
      stopInterviewRef.current();

      if (complete && sessionUniqueId) {
        try {
          await completeInterviewApi({
            sessionUniqueId,
          }).unwrap();
        } catch (error) {
          console.error(error);
        }
      }

      if (navigate) {
        router.replace("/candidate/interviews/thank-you");
        return;
      }

      endingRef.current = false;
      setIsEnding(false);
    },
    [completeInterviewApi, router],
  );

  endInterviewRef.current = endInterview;

  useEffect(() => {
    return () => {
      void cameraChunkRecorderRef.current.stop();
      void screenChunkRecorderRef.current.stop();

      screenShareRef.current.stop();

      cleanupRef.current();

      stopAudioRef.current();

      stopInterviewRef.current();
    };
  }, []);

  /**
   * ------------------------------------------------------------------
   * Return
   * ------------------------------------------------------------------
   */

  return {
    interview: {
      interviewStarted,

      isStarting,
      isEnding,
      isCompleted,
      outro,
      startStatus,

      session,

      currentQuestion,

      elapsedSeconds,

      cameraVideoRef,

      cameraStreamRef,

      stopInterview,

      setCurrentQuestion,
    },

    audio: {
      audioRef,

      isAISpeaking,

      isAudioLoading,

      canAnswer,

      handleLoadStart,

      handleCanPlay,

      handlePlay,

      handleEnded,

      handleError,
    },

    recorder: {
      recordingStatus,

      recordingTime,

      isSubmittingAnswer,

      cameraUploading: cameraChunkRecorder.isUploading,
      screenUploading: screenChunkRecorder.isUploading,
    },

    actions: {
      startInterview,

      handleAnswer,

      endInterview,
    },
    stt: {
      transcript: stt.transcript,
      partialTranscript: stt.partialTranscript,
      isListening: stt.isListening,
    },
  };
};
