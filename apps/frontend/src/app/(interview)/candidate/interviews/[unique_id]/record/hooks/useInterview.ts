"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { toast } from "react-toastify";

import { useCreateInterviewSessionMutation } from "@/services/candidateInterview";

import {
  CreateInterviewSessionResponse,
  InterviewQuestion,
} from "@/types/candidate-interview";

type StartStatus = "idle" | "starting" | "started" | "completed" | "error";

interface UseInterviewProps {
  uniqueId: string;

  videoDeviceId?: string | null;

  audioDeviceId?: string | null;
}

export const useInterview = ({
  uniqueId,
  videoDeviceId,
  audioDeviceId,
}: UseInterviewProps) => {
  const [createInterviewSession] = useCreateInterviewSessionMutation();
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);

  const cameraStreamRef = useRef<MediaStream | null>(null);

  const [startStatus, setStartStatus] = useState<StartStatus>("idle");
  const [outro, setOutro] = useState<string | null>(null);
  const [pendingCompletion, setPendingCompletion] = useState(false);
  const [session, setSession] = useState<
    CreateInterviewSessionResponse["session"] | null
  >(null);

  const [currentQuestion, setCurrentQuestion] =
    useState<InterviewQuestion | null>(null);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const interviewStarted = startStatus === "started";

  const isStarting = startStatus === "starting";

  const stopStreams = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());

      cameraStreamRef.current = null;
    }

    if (cameraVideoRef.current) {
      cameraVideoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera and microphone are not supported.");
    }

    stopStreams();

    console.log({
      videoDeviceId,
      audioDeviceId,
    });

    const devices = await navigator.mediaDevices.enumerateDevices();

    console.table(devices);

    const stream = await navigator.mediaDevices.getUserMedia({
      video: videoDeviceId
        ? {
            deviceId: videoDeviceId,
          }
        : true,

      audio: audioDeviceId
        ? {
            deviceId: audioDeviceId,
          }
        : true,
    });

    cameraStreamRef.current = stream;

    return stream;
  }, [videoDeviceId, audioDeviceId, stopStreams]);

  const beginStarting = useCallback(() => {
    if (startStatus === "starting" || startStatus === "started") {
      return false;
    }

    setStartStatus("starting");

    return true;
  }, [startStatus]);

  const failStart = useCallback(
    (error?: unknown, fallbackMessage?: string) => {
      stopStreams();

      setStartStatus("error");

      const apiError = error as {
        data?: {
          message?: string;
        };
        message?: string;
        name?: string;
      };

      if (fallbackMessage) {
        toast.error(fallbackMessage);
      } else if (apiError?.name === "NotAllowedError") {
        toast.error("Camera and microphone permission is required.");
      } else if (apiError?.message) {
        toast.error(apiError.message);
      } else if (apiError?.data?.message) {
        toast.error(apiError.data.message);
      } else {
        toast.error("Unable to start interview.");
      }
    },
    [stopStreams],
  );

  const createSession = useCallback(async () => {
    const response = await createInterviewSession(uniqueId).unwrap();

    if (!response.success || !response.data) {
      throw new Error(response.message || "Unable to start interview.");
    }

    setSession(response.data.session);

    setCurrentQuestion(response.data.question);

    return response.data;
  }, [uniqueId, createInterviewSession]);

  useEffect(() => {
    if (!interviewStarted) {
      return;
    }

    const video = cameraVideoRef.current;

    const stream = cameraStreamRef.current;

    if (!video || !stream) {
      return;
    }

    video.srcObject = stream;

    video.play().catch(console.error);
  }, [interviewStarted]);

  useEffect(() => {
    if (!interviewStarted || !session?.startedAt) {
      return;
    }

    const updateTimer = () => {
      const started = new Date(session.startedAt).getTime();

      const elapsed = Math.max(0, Math.floor((Date.now() - started) / 1000));

      setElapsedSeconds(elapsed);

      if (session.endsAt) {
        const end = new Date(session.endsAt).getTime();

        if (Date.now() >= end) {
          console.log("Interview expired");
        }
      }
    };

    updateTimer();

    const interval = window.setInterval(updateTimer, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [interviewStarted, session?.startedAt, session?.endsAt]);

  const markInterviewStarted = useCallback(() => {
    setStartStatus("started");
  }, []);

  const stopInterview = useCallback(() => {
    stopStreams();

    setSession(null);

    setCurrentQuestion(null);

    setElapsedSeconds(0);

    setStartStatus("idle");

    setOutro(null);
  }, [stopStreams]);

  const completeInterview = useCallback((outroText?: string | null) => {
    // Don't stop camera/mic yet.
    // Wait until the outro finishes playing.

    setPendingCompletion(true);
    setOutro(outroText ?? null);
  }, []);

  const finishInterview = useCallback(() => {
    stopStreams();

    setStartStatus("completed");
  }, [stopStreams]);

  useEffect(() => {
    return () => {
      stopStreams();
    };
  }, [stopStreams]);

  const isCompleted = startStatus === "completed";

  return {
    interviewStarted,

    isStarting,
    isCompleted,
    outro,
    startStatus,

    session,

    setSession,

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

    completeInterview,
    finishInterview,
    pendingCompletion,

    stopStreams,

    setCurrentQuestion,
  };
};
