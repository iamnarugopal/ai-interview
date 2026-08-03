"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useInterview } from "./useInterview";
import { useQuestionAudio } from "./useQuestionAudio";
import { useCandidateRecorder } from "./useCandidateRecorder";
import {
  useCompleteInterviewMutation,
  useSubmitAnswerMutation,
} from "@/services/candidateInterview";
import { useElevenLabsSTT } from "./useElevenLabsSTT";
import { useRouter } from "next/navigation";

interface UseInterviewFlowProps {
  uniqueId: string;

  videoDeviceId?: string | null;

  audioDeviceId?: string | null;
}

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
  const interview = useInterview({
    uniqueId,
    videoDeviceId,
    audioDeviceId,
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

      try {
        await completeInterviewApi({
          sessionUniqueId: interview.session.uniqueId,
        }).unwrap();
      } catch (error) {
        console.error(error);
      }

      interview.finishInterview();

      router.replace("/candidate/interview/thank-you");
    },
  });

  const recorder = useCandidateRecorder({
    streamRef: interview.cameraStreamRef,
  });

  const stt = useElevenLabsSTT({
    sessionUniqueId: interview.session?.uniqueId ?? "",
    streamRef: interview.cameraStreamRef, // add this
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

    startInterview: startInterviewSession,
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

  const startInterview = useCallback(() => {
    return startInterviewSession();
  }, [startInterviewSession]);

  /**
   * ------------------------------------------------------------------
   * Submit Answer
   * ------------------------------------------------------------------
   *
   * This function is responsible for:
   *
   * 1. Preparing FormData
   * 2. Calling submit answer API
   * 3. Updating current question
   * 4. Resetting recorder
   *
   * Right now the API call is a placeholder.
   */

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
      currentQuestion,
      recordingTime,
      resetRecording,
      session,
      setCurrentQuestion,
      stopInterview,
      submitAnswer,
      interview,
      stt.transcript,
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

  /**
   * ------------------------------------------------------------------
   * Cleanup
   * ------------------------------------------------------------------
   */

  useEffect(() => {
    return () => {
      cleanup();

      stopAudio();

      stopInterview();
    };
  }, [cleanup, stopAudio, stopInterview]);

  /**
   * ------------------------------------------------------------------
   * Return
   * ------------------------------------------------------------------
   */

  return {
    interview: {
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
    },

    actions: {
      startInterview,

      handleAnswer,
    },
    stt: {
      transcript: stt.transcript,
      partialTranscript: stt.partialTranscript,
      isListening: stt.isListening,
    },
  };
};
