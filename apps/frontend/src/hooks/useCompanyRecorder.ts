import { useCallback, useEffect, useRef, useState } from "react";
import { useMediaRecorderCore } from "./useMediaRecorderCore";
import { Status } from "@/types/video";

export const useCompanyRecorder = (countdownDefault = 3) => {
  const {
    stream,
    devices,
    startRecording,
    stopRecording,
    cancelRecording,
    recordedBlob,
    getFile,
    setVideoDevice,
    setAudioDevice,
    getStream,
    cleanup: coreCleanup,
    error,
    resetRecording,
  } = useMediaRecorderCore();

  const [status, setStatus] = useState<Status>("idle");
  const [countdown, setCountdown] = useState(countdownDefault);
  const [countdownValue, setCountdownValue] = useState(countdownDefault);

  const [recordingTime, setRecordingTime] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }, []);

  // 🎥 Ask permission + init modal
  const requestPermission = useCallback(async () => {
    try {
      setStatus("permission");
      await getStream();
      setStatus("ready");
    } catch {
      setStatus("idle");
    }
  }, [getStream]);

  const handleStartRecording = useCallback(async () => {
    clearTimers();

    setStatus("recording");
    setRecordingTime(0);

    timerRef.current = setInterval(() => {
      setRecordingTime((prev) => prev + 1);
    }, 1000);

    try {
      await startRecording();
    } catch {
      clearTimers();
      setStatus("idle");
      // return;
    }
  }, [startRecording, clearTimers]);

  // ⏱ Countdown logic
  const startCountdown = useCallback(() => {
    clearTimers();

    setStatus("countdown");
    setCountdownValue(countdown);

    countdownRef.current = setInterval(() => {
      setCountdownValue((prev) => {
        if (prev <= 1) {
          if (countdownRef.current) {
            clearInterval(countdownRef.current);
            countdownRef.current = null;
          }
          // clearTimers();
          handleStartRecording();
          return 0;
        }

        return prev - 1;
      });
    }, 1000);
  }, [countdown, handleStartRecording, clearTimers]);

  // 🛑 Stop recording
  const handleStopRecording = useCallback(() => {
    stopRecording();
    // clearTimers();

    // setStatus("preview");

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
  }, [stopRecording, stream]);

  useEffect(() => {
    if (recordedBlob) {
      clearTimers();
      setStatus("preview");
    }
  }, [recordedBlob, clearTimers]);

  const recordAgain = useCallback(async () => {
    clearTimers();

    cancelRecording();
    resetRecording();

    setRecordingTime(0);
    setCountdownValue(countdown);
    setStatus("idle");

    try {
      await getStream();
      setStatus("ready");
      startCountdown();
    } catch {
      setStatus("idle");
    }
  }, [
    clearTimers,
    cancelRecording,
    resetRecording,
    countdown,
    getStream,
    startCountdown,
  ]);

  // ❌ Close modal + cleanup
  const handleClose = useCallback(() => {
    clearTimers();

    cancelRecording();
    coreCleanup();
    resetRecording();

    setStatus("idle");
    setRecordingTime(0);
    setCountdownValue(countdown);
  }, [clearTimers, cancelRecording, coreCleanup, resetRecording, countdown]);

  // 🧹 Auto cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  useEffect(() => {
    return () => {
      handleClose();
    };
  }, [handleClose]);
  
  return {
    stream,
    devices,
    setVideoDevice,
    setAudioDevice,

    status,
    isReady: status === "ready",
    isRecording: status === "recording",
    isPreview: status === "preview",
    isCounting: status === "countdown",

    countdownValue,
    setCountdown,
    recordingTime,

    recordedBlob,

    requestPermission,
    startCountdown,
    stopRecording: handleStopRecording,
    recordAgain,
    getFile,
    handleClose,

    error,
  };
};
