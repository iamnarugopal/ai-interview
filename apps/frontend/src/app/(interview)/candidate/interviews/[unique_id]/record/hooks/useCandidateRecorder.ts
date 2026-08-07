import { useCallback, useEffect, useRef, useState } from "react";
import { useMediaRecorderCore } from "../../../../../../../hooks/useMediaRecorderCore";
import { CandidateStatus } from "@/types/video";

interface UseCandidateRecorderProps {
  streamRef: React.RefObject<MediaStream | null>;
}

export const useCandidateRecorder = ({
  streamRef,
}: UseCandidateRecorderProps) => {
  const { startRecording, stopRecording, cancelRecording, cleanup } =
    useMediaRecorderCore({
      externalStreamRef: streamRef,
    });

  const [status, setStatus] = useState<CandidateStatus>("idle");
  const [recordingTime, setRecordingTime] = useState(0);
  const recordingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const onSubmitRef = useRef<((blob: Blob) => void) | null>(null);

  // ─── Duplicate-submit guard ────────────────────────────────────────────────
  // Prevents the auto-timer and a manual click firing submit simultaneously.
  const isSubmittingRef = useRef(false);

  // ─── Helpers ───────────────────────────────────────────────────────────────

  const clearRecordingInterval = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
  };

  const startAnswerRecording = useCallback(
    async (onSubmit: (blob: Blob) => void) => {
      onSubmitRef.current = onSubmit;

      setRecordingTime(0);

      setStatus("recording");

      isSubmittingRef.current = false;

      const blobPromise = startRecording({
        mode: "audio",
      });

      clearRecordingInterval();

      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      try {
        const blob = await blobPromise;

        onSubmitRef.current?.(blob);
      } catch {}
    },
    [startRecording],
  );

  const stopAnswerRecording = useCallback(() => {
    if (isSubmittingRef.current) {
      return;
    }

    isSubmittingRef.current = true;

    clearRecordingInterval();

    stopRecording();

    setStatus("submitting");
  }, [stopRecording]);

  const reset = useCallback(() => {
    clearRecordingInterval();

    cancelRecording();

    setRecordingTime(0);

    setStatus("idle");

    isSubmittingRef.current = false;

    onSubmitRef.current = null;
  }, [cancelRecording]);

  useEffect(() => {
    return () => {
      clearRecordingInterval();

      cleanup();
    };
  }, [cleanup]);

  return {
    status,

    recordingTime,

    setStatus,

    startAnswerRecording,

    stopAnswerRecording,

    reset,

    cleanup,
  };
};
