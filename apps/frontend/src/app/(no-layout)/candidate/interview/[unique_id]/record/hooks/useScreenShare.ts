"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface UseScreenShareProps {
  onEnded?: () => void;
}

export interface UseScreenShareReturn {
  stream: MediaStream | null;

  isSharing: boolean;

  start: () => Promise<MediaStream>;

  stop: () => void;
}

export const useScreenShare = ({
  onEnded,
}: UseScreenShareProps = {}): UseScreenShareReturn => {
  const streamRef = useRef<MediaStream | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);

  const [isSharing, setIsSharing] = useState(false);

  /**
   * ----------------------------------------------------------
   * Stop
   * ----------------------------------------------------------
   */
  const stop = useCallback(() => {
    if (!streamRef.current) {
      return;
    }

    streamRef.current.getTracks().forEach((track) => {
      track.onended = null;

      track.stop();
    });

    streamRef.current = null;

    setStream(null);

    setIsSharing(false);
  }, []);

  /**
   * ----------------------------------------------------------
   * Start
   * ----------------------------------------------------------
   */
  const start = useCallback(async () => {
    if (streamRef.current) {
      return streamRef.current;
    }

    const mediaStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        frameRate: 15,
      },
      audio: false,
    });

    const videoTrack = mediaStream.getVideoTracks()[0];

    if (!videoTrack) {
      mediaStream.getTracks().forEach((track) => track.stop());

      throw new Error("Screen sharing is required.");
    }

    const settings = videoTrack.getSettings();

    // Chrome / Edge
    if ("displaySurface" in settings) {
      if (settings.displaySurface !== "monitor") {
        mediaStream.getTracks().forEach((track) => track.stop());

        throw new Error("Please share your entire screen.");
      }
    }

    videoTrack.onended = () => {
      streamRef.current = null;

      setStream(null);

      setIsSharing(false);

      onEnded?.();
    };

    streamRef.current = mediaStream;

    setStream(mediaStream);

    setIsSharing(true);

    return mediaStream;
  }, [onEnded]);

  /**
   * ----------------------------------------------------------
   * Cleanup
   * ----------------------------------------------------------
   */
  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    stream,

    isSharing,

    start,

    stop,
  };
};
