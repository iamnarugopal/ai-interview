"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useUploadMediaChunkMutation } from "@/services/candidateInterview";

import { withChunkUploadLock } from "./chunkUploadLock";
import {
  UploadChunk,
  MediaType,
  UseInterviewChunkRecorderProps,
  UseInterviewChunkRecorderReturn,
} from "./types";

const UPLOAD_FLUSH_INTERVAL_MS = 100;
const MAX_UPLOAD_RETRIES = 3;
const UPLOAD_TIMEOUT_MS = 120_000;

const getMimeTypeCandidates = (
  stream: MediaStream,
  recordingMediaType: MediaType,
): string[] => {
  const hasAudio = stream.getAudioTracks().length > 0;
  const includeAudio = recordingMediaType === "camera" && hasAudio;

  return includeAudio
    ? [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
        "",
      ]
    : ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", ""];
};

const assertStreamIsRecordable = (stream: MediaStream) => {
  const videoTrack = stream.getVideoTracks()[0];

  if (!videoTrack) {
    throw new Error("A video track is required for recording.");
  }

  if (videoTrack.readyState !== "live") {
    throw new Error("Video track is not active.");
  }
};

const toUploadBlob = (blob: Blob) => {
  if (blob.type) {
    return blob;
  }

  return new Blob([blob], { type: "video/webm" });
};

const buildRecorderOptions = (
  stream: MediaStream,
  mediaType: MediaType,
  mimeType: string,
  videoBitsPerSecond: number,
): MediaRecorderOptions => {
  const options: MediaRecorderOptions = {};

  if (mimeType) {
    options.mimeType = mimeType;
  }

  if (mediaType === "camera") {
    options.videoBitsPerSecond = videoBitsPerSecond;

    if (stream.getAudioTracks().length > 0) {
      options.audioBitsPerSecond = 128_000;
    }
  }

  return options;
};

export const useInterviewChunkRecorder = ({
  sessionUniqueId,
  mediaType,
  chunkDuration = 10000,
  videoBitsPerSecond = 1_500_000,
}: UseInterviewChunkRecorderProps): UseInterviewChunkRecorderReturn => {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const streamRef = useRef<MediaStream | null>(null);

  const isActiveRef = useRef(false);

  const recorderConfigRef = useRef<MediaRecorderOptions | null>(null);

  const recordingStartedAtRef = useRef<Date | null>(null);

  const chunkIndexRef = useRef(0);

  const uploadQueueRef = useRef<UploadChunk[]>([]);

  const isUploadingRef = useRef(false);

  const stopPromiseResolveRef = useRef<(() => void) | null>(null);

  const stoppingRef = useRef(false);

  const recorderStoppedRef = useRef(false);

  const sessionUniqueIdRef = useRef(sessionUniqueId);

  const chunkTimeoutRef = useRef<number | null>(null);

  const [uploadMediaChunk] = useUploadMediaChunkMutation();

  const [isRecording, setIsRecording] = useState(false);

  const [isUploading, setIsUploading] = useState(false);

  const [uploadedChunks, setUploadedChunks] = useState(0);

  const [pendingUploads, setPendingUploads] = useState(0);

  useEffect(() => {
    if (sessionUniqueId) {
      sessionUniqueIdRef.current = sessionUniqueId;
    }
  }, [sessionUniqueId]);

  const clearChunkTimeout = useCallback(() => {
    if (chunkTimeoutRef.current !== null) {
      window.clearTimeout(chunkTimeoutRef.current);

      chunkTimeoutRef.current = null;
    }
  }, []);

  const enqueueChunk = useCallback(
    (blob: Blob) => {
      const startedAt = new Date(
        recordingStartedAtRef.current!.getTime() +
          (chunkIndexRef.current - 1) * chunkDuration,
      ).toISOString();

      uploadQueueRef.current.push({
        blob,

        chunkIndex: chunkIndexRef.current,

        startedAt,

        durationSeconds: chunkDuration / 1000,

        mediaType,
        retries: 0,
      });

      console.log(
        `[Recorder:${mediaType}] Chunk ${chunkIndexRef.current} queued (${blob.size} bytes)`,
      );

      setPendingUploads(uploadQueueRef.current.length);

      void processQueueRef.current();

      chunkIndexRef.current += 1;
    },
    [chunkDuration, mediaType],
  );

  const resolveStopIfReady = useCallback(() => {
    if (
      recorderStoppedRef.current &&
      stoppingRef.current &&
      stopPromiseResolveRef.current &&
      uploadQueueRef.current.length === 0 &&
      !isUploadingRef.current
    ) {
      stopPromiseResolveRef.current();

      stopPromiseResolveRef.current = null;

      stoppingRef.current = false;

      recorderStoppedRef.current = false;
    }
  }, []);

  const processQueue = useCallback(async () => {
    if (isUploadingRef.current) {
      return;
    }

    if (!uploadQueueRef.current.length) {
      resolveStopIfReady();

      return;
    }

    const activeSessionId = sessionUniqueIdRef.current;

    if (!activeSessionId) {
      console.warn(
        `[Recorder:${mediaType}] Waiting for session id before uploading chunks.`,
      );

      window.setTimeout(() => {
        void processQueueRef.current();
      }, UPLOAD_FLUSH_INTERVAL_MS);

      return;
    }

    isUploadingRef.current = true;

    setIsUploading(true);

    try {
      while (uploadQueueRef.current.length) {
        const chunk = uploadQueueRef.current[0];

        await withChunkUploadLock(async () => {
          await Promise.race([
            uploadMediaChunk({
              sessionUniqueId: activeSessionId,

              file: toUploadBlob(chunk.blob),

              mediaType: chunk.mediaType,

              chunkIndex: chunk.chunkIndex,

              durationSeconds: chunk.durationSeconds,

              startedAt: chunk.startedAt,
            }).unwrap(),

            new Promise((_, reject) =>
              setTimeout(
                () => reject(new Error("Upload timeout")),
                UPLOAD_TIMEOUT_MS,
              ),
            ),
          ]);
        });

        uploadQueueRef.current.shift();

        setUploadedChunks((prev) => prev + 1);

        setPendingUploads(uploadQueueRef.current.length);
      }
    } catch (error) {
      const chunk = uploadQueueRef.current[0];

      if (chunk) {
        chunk.retries++;

        console.error(
          `[Recorder:${mediaType}] Chunk ${chunk.chunkIndex} upload failed (attempt ${chunk.retries}/${MAX_UPLOAD_RETRIES})`,
          error,
        );

        if (chunk.retries >= MAX_UPLOAD_RETRIES) {
          console.error(
            `[Recorder:${mediaType}] Chunk ${chunk.chunkIndex} upload failed permanently.`,
          );

          uploadQueueRef.current.shift();

          setPendingUploads(uploadQueueRef.current.length);
        } else {
          await new Promise((resolve) =>
            setTimeout(resolve, chunk.retries * 2000),
          );
        }
      }
    } finally {
      isUploadingRef.current = false;

      setIsUploading(false);

      if (uploadQueueRef.current.length) {
        void processQueueRef.current();

        return;
      }

      resolveStopIfReady();
    }
  }, [mediaType, resolveStopIfReady, uploadMediaChunk]);

  const processQueueRef = useRef(processQueue);

  processQueueRef.current = processQueue;

  const flushUploads = useCallback(async () => {
    if (uploadQueueRef.current.length) {
      void processQueueRef.current();
    }

    while (uploadQueueRef.current.length > 0 || isUploadingRef.current) {
      if (!isUploadingRef.current && uploadQueueRef.current.length > 0) {
        await processQueueRef.current();
      }

      await new Promise((resolve) =>
        setTimeout(resolve, UPLOAD_FLUSH_INTERVAL_MS),
      );
    }
  }, []);

  const recordNextChunk = useCallback(() => {
    if (!isActiveRef.current || !streamRef.current || !recorderConfigRef.current) {
      return;
    }

    try {
      assertStreamIsRecordable(streamRef.current);
    } catch (error) {
      console.error(`[Recorder:${mediaType}] Stream is no longer recordable`, error);

      isActiveRef.current = false;

      return;
    }

    const recorder = new MediaRecorder(
      streamRef.current,
      recorderConfigRef.current,
    );

    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (!event.data || event.data.size === 0) {
        return;
      }

      enqueueChunk(event.data);
    };

    recorder.onerror = (event) => {
      console.error(`[Recorder:${mediaType} Error]`, event);
    };

    recorder.onstop = () => {
      clearChunkTimeout();

      mediaRecorderRef.current = null;

      if (isActiveRef.current && !stoppingRef.current) {
        recordNextChunk();

        return;
      }

      recorderStoppedRef.current = true;

      setIsRecording(false);

      console.log(`[Recorder:${mediaType}] Stopped`);

      resolveStopIfReady();
    };

    recorder.start();

    setIsRecording(true);

    console.log(`[Recorder:${mediaType}] Recording chunk ${chunkIndexRef.current}`, {
      mimeType: recorder.mimeType,
      sessionUniqueId: sessionUniqueIdRef.current,
    });

    chunkTimeoutRef.current = window.setTimeout(() => {
      if (recorder.state === "recording") {
        recorder.stop();
      }
    }, chunkDuration);
  }, [chunkDuration, clearChunkTimeout, enqueueChunk, mediaType, resolveStopIfReady]);

  const resolveRecorderConfig = useCallback(
    (stream: MediaStream) => {
      const mimeTypeCandidates = getMimeTypeCandidates(stream, mediaType);

      for (const mimeType of mimeTypeCandidates) {
        if (mimeType && !MediaRecorder.isTypeSupported(mimeType)) {
          continue;
        }

        const options = buildRecorderOptions(
          stream,
          mediaType,
          mimeType,
          videoBitsPerSecond,
        );

        try {
          new MediaRecorder(stream, options);

          recorderConfigRef.current = options;

          return options;
        } catch {
          continue;
        }
      }

      throw new Error("WebM recording is not supported.");
    },
    [mediaType, videoBitsPerSecond],
  );

  const start = useCallback(
    async (stream: MediaStream, activeSessionUniqueId?: string) => {
      if (mediaRecorderRef.current || isActiveRef.current) {
        return;
      }

      if (activeSessionUniqueId) {
        sessionUniqueIdRef.current = activeSessionUniqueId;
      }

      assertStreamIsRecordable(stream);

      resolveRecorderConfig(stream);

      streamRef.current = stream;

      isActiveRef.current = true;

      recordingStartedAtRef.current = new Date();

      chunkIndexRef.current = 1;

      uploadQueueRef.current = [];

      stoppingRef.current = false;

      recorderStoppedRef.current = false;

      stopPromiseResolveRef.current = null;

      setUploadedChunks(0);

      setPendingUploads(0);

      recordNextChunk();
    },
    [recordNextChunk, resolveRecorderConfig],
  );

  const stop = useCallback(async () => {
    isActiveRef.current = false;

    stoppingRef.current = true;

    clearChunkTimeout();

    const recorder = mediaRecorderRef.current;

    if (!recorder) {
      recorderStoppedRef.current = true;

      await flushUploads();

      resolveStopIfReady();

      return;
    }

    await new Promise<void>((resolve) => {
      stopPromiseResolveRef.current = resolve;

      if (recorder.state === "recording") {
        recorder.stop();
        return;
      }

      recorderStoppedRef.current = true;

      resolve();
    });

    mediaRecorderRef.current = null;

    await flushUploads();
  }, [clearChunkTimeout, flushUploads, resolveStopIfReady]);

  return {
    isRecording,

    isUploading,

    uploadedChunks,

    pendingUploads,

    start,

    stop,

    flushUploads,
  };
};
