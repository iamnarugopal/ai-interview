"use client";

import { useCallback, useEffect, useState } from "react";

import { useInterview } from "./useInterview";
import { useQuestionAudio } from "./useQuestionAudio";
import { useCandidateRecorder } from "./useCandidateRecorder";
import { useSubmitAnswerMutation } from "@/services/candidateInterview";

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
  /**
   * ------------------------------------------------------------------
   * Hooks
   * ------------------------------------------------------------------
   */

  const interview = useInterview({
    uniqueId,
    videoDeviceId,
    audioDeviceId,
  });

  const audio = useQuestionAudio();

  const recorder = useCandidateRecorder({
    streamRef: interview.cameraStreamRef,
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
      audioBlob: Blob,
      activeSession: NonNullable<typeof session>,
      activeQuestion: NonNullable<typeof currentQuestion>,
    ) => {
      try {
        const formData = new FormData();

        formData.append(
          "audio",
          audioBlob,
          `question-${activeQuestion.sequence}.webm`,
        );

        formData.append("questionUniqueId", activeQuestion.uniqueId);

        formData.append("duration", String(recordingTime));

        formData.append("mimeType", audioBlob.type);

        const response = await submitAnswer({
          sessionUniqueId: activeSession.uniqueId,
          body: formData,
        }).unwrap();

        if (!response.success || !response.data) {
          throw new Error(response.message ?? "Unable to submit answer.");
        }

        const data = response.data;

        /**
         * Interview completed.
         */
        if (data.completed) {
          stopInterview();

          return;
        }

        /**
         * Update interview session.
         */
        interview.setSession(data.session);

        /**
         * Load next question.
         */
        if (data.question) {
          setCurrentQuestion(data.question);
        }

        /**
         * Ready for next answer.
         */
        resetRecording();
      } catch (error) {
        console.error(error);

        resetRecording();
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
    ],
  );

  /**
   * ------------------------------------------------------------------
   * Answer Button
   * ------------------------------------------------------------------
   */

  const handleAnswer = useCallback(() => {
    if (isSubmittingAnswer) {
      return;
    }

    if (!session || !currentQuestion) {
      return;
    }

    /**
     * Clicking while recording
     * means submit.
     */
    if (recordingStatus === "recording") {
      stopAnswerRecording();

      return;
    }

    /**
     * Capture references.
     * This prevents stale values after re-render.
     */
    const activeSession = session;
    const activeQuestion = currentQuestion;

    startAnswerRecording((blob) =>
      submitRecordedAnswer(blob, activeSession, activeQuestion),
    );
  }, [
    isSubmittingAnswer,
    recordingStatus,
    session,
    currentQuestion,
    startAnswerRecording,
    stopAnswerRecording,
    submitAnswer,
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
  };
};
