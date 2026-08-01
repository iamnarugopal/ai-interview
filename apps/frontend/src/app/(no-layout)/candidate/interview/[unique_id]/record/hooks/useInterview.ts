"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { toast } from "react-toastify";

import { useCreateInterviewSessionMutation } from "@/services/candidateInterview";

import {
  CreateInterviewSessionResponse,
  InterviewQuestion,
} from "@/types/candidate-interview";

type StartStatus = "idle" | "starting" | "started" | "error";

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

    const stream = await navigator.mediaDevices.getUserMedia({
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
    });

    cameraStreamRef.current = stream;

    return stream;
  }, [videoDeviceId, audioDeviceId, stopStreams]);

  const startInterview = useCallback(async () => {
    if (isStarting) return;

    try {
      setStartStatus("starting");

      // 1. Start camera + microphone
      await startCamera();

      // 2. Create interview session
      const response = await createInterviewSession(uniqueId).unwrap();

      if (!response.success || !response.data) {
        throw new Error(response.message || "Unable to start interview.");
      }

      // 3. Save session
      setSession(response.data.session);

      // 4. Save first question
      setCurrentQuestion(response.data.question);

      // 5. Mark interview started
      setStartStatus("started");

      return response.data;
    } catch (error) {
      console.error(error);

      stopStreams();

      setStartStatus("error");

      const apiError = error as {
        data?: {
          message?: string;
        };
        message?: string;
        name?: string;
      };

      if (apiError.name === "NotAllowedError") {
        toast.error("Camera and microphone permission is required.");
      } else {
        toast.error(
          apiError.data?.message ||
            apiError.message ||
            "Unable to start interview.",
        );
      }

      throw error;
    }
  }, [isStarting, uniqueId, startCamera, stopStreams, createInterviewSession]);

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

  const stopInterview = useCallback(() => {
    stopStreams();

    setSession(null);

    setCurrentQuestion(null);

    setElapsedSeconds(0);

    setStartStatus("idle");
  }, [stopStreams]);

  useEffect(() => {
    return () => {
      stopStreams();
    };
  }, [stopStreams]);

  return {
    interviewStarted,

    isStarting,

    startStatus,

    session,

    setSession,

    currentQuestion,

    elapsedSeconds,

    cameraVideoRef,

    cameraStreamRef,

    startInterview,

    stopInterview,

    stopStreams,

    setCurrentQuestion,
  };
};
