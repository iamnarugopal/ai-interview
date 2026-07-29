import { useCallback, useEffect, useRef, useState } from "react";
import { useMediaRecorderCore } from "./useMediaRecorderCore";
import { CandidateStatus } from "@/types/video";

export const useCandidateRecorder = () => {
  const {
    stream,
    devices,
    micLevel,
    isMicVerified,
    setAudioDevice,
    setVideoDevice,
    getStream,
    startRecording,
    cancelRecording,
    stopRecording,
    cleanup,
    error,
  } = useMediaRecorderCore();

  const [status, setStatus] = useState<CandidateStatus>("idle");
  const [thinkingLeft, setThinkingLeft] = useState(0);
  const [manualCountdown, setManualCountdown] = useState<number | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);

  // ─── Refs for timers and config ────────────────────────────────────────────
  const thinkingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const recordingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const manualIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const maxRecordingTimeRef = useRef(60);
  const onSubmitRef = useRef<((blob: Blob) => void) | null>(null);

  // ─── Duplicate-submit guard ────────────────────────────────────────────────
  // Prevents the auto-timer and a manual click firing submit simultaneously.
  const isSubmittingRef = useRef(false);

  // ─── Helpers ───────────────────────────────────────────────────────────────
  const clearThinkingInterval = () => {
    if (thinkingIntervalRef.current) {
      clearInterval(thinkingIntervalRef.current);
      thinkingIntervalRef.current = null;
    }
  };

  const clearRecordingInterval = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
  };

  const clearManualInterval = () => {
    if (manualIntervalRef.current) {
      clearInterval(manualIntervalRef.current);
      manualIntervalRef.current = null;
    }
  };

  // ─── Core recording flow ───────────────────────────────────────────────────
  const startRecordingFlow = useCallback(async () => {
    setStatus("recording");
    setRecordingTime(0);
    isSubmittingRef.current = false;

    // startRecording now returns a Promise<Blob> — no more 300ms setTimeout race.
    const blobPromise = startRecording();

    // Tick the visible recording timer independently of the blob promise
    clearRecordingInterval();
    recordingIntervalRef.current = setInterval(() => {
      setRecordingTime((prev) => {
        const next = prev + 1;
        if (next >= maxRecordingTimeRef.current) {
          // Auto-submit when max time is reached
          handleSubmit();
        }
        return next;
      });
    }, 1000);

    // Wait for the blob after stopRecording() is called (from handleSubmit)
    try {
      const blob = await blobPromise;
      onSubmitRef.current?.(blob);
    } catch {
      // Recording was cancelled (cleanup called) — nothing to do
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startRecording]);

  // ─── Public API ────────────────────────────────────────────────────────────

  /**
   * Call once after the question video ends.
   * Ensures the stream is live, then starts the thinking countdown.
   * Does NOT re-open the stream if it's already active (avoids a flash).
   */
  const startInterviewFlow = useCallback(
    async ({
      thinkingTime,
      maxRecordingTime,
      onSubmit,
    }: {
      thinkingTime: number;
      maxRecordingTime: number;
      onSubmit: (blob: Blob) => void;
    }) => {
      maxRecordingTimeRef.current = maxRecordingTime;
      onSubmitRef.current = onSubmit;

      // Only open stream if not already active — preserves the permission-page preview
      if (!stream) {
        await getStream();
      }

      clearThinkingInterval();
      setStatus("thinking");
      setThinkingLeft(thinkingTime);

      thinkingIntervalRef.current = setInterval(() => {
        setThinkingLeft((prev) => {
          if (prev <= 1) {
            clearThinkingInterval();
            startRecordingFlow();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    },
    [stream, getStream, startRecordingFlow],
  );

  /**
   * Candidate clicked "Answer Now" during thinking time.
   * Cancels the thinking timer and starts a 3-second pre-recording countdown.
   */
  const triggerManualAnswerNow = useCallback(() => {
    if (status !== "thinking") return;

    clearThinkingInterval();
    clearManualInterval();

    setStatus("manual-countdown");
    setManualCountdown(3);

    manualIntervalRef.current = setInterval(() => {
      setManualCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearManualInterval();
          setManualCountdown(null);
          startRecordingFlow();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  }, [status, startRecordingFlow]);

  /**
   * Stop recording and hand the blob up.
   * Guarded against double-invocation (timer + manual click race).
   */
  const handleSubmit = useCallback(() => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    clearRecordingInterval();
    stopRecording();
    setStatus("submitting");
    // The blob is delivered via the Promise in startRecordingFlow — no timeout needed.
  }, [stopRecording]);

  const resetInterviewState = useCallback(() => {
    clearThinkingInterval();
    clearManualInterval();
    clearRecordingInterval();

    cancelRecording();

    setStatus("idle");
    setThinkingLeft(0);
    setManualCountdown(null);
    setRecordingTime(0);

    isSubmittingRef.current = false;
    onSubmitRef.current = null;
  }, [cancelRecording]);

  // ─── Cleanup on unmount ────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      clearThinkingInterval();
      clearManualInterval();
      clearRecordingInterval();
      cleanup();
    };
    // cleanup is stable (useCallback in core), safe to list
  }, [cleanup]);

  return {
    // stream & devices
    stream,
    devices,
    error,
    micLevel,
    isMicVerified,

    // status
    status,
    setStatus,

    // countdown values
    thinkingLeft,
    manualCountdown,
    recordingTime,

    // device setters
    setAudioDevice,
    setVideoDevice,
    getStream,

    // interview flow
    startInterviewFlow,
    triggerManualAnswerNow,
    handleSubmit,
    resetInterviewState,
    // cleanup
    cleanup,
  };
};
