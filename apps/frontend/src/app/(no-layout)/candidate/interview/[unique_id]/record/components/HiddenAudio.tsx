"use client";

import React from "react";

interface HiddenAudioProps {
  audioRef: React.RefObject<HTMLAudioElement | null>;

  onLoadStart?: () => void;

  onCanPlay?: () => void;

  onPlay?: () => void;

  onEnded?: () => void;

  onError?: () => void;
}

const HiddenAudio = ({
  audioRef,
  onLoadStart,
  onCanPlay,
  onPlay,
  onEnded,
  onError,
}: HiddenAudioProps) => {
  return (
    <audio
      ref={audioRef}
      hidden
      preload="auto"
      onLoadStart={onLoadStart}
      onCanPlay={onCanPlay}
      onPlay={onPlay}
      onEnded={onEnded}
      onError={onError}
    />
  );
};

export default React.memo(HiddenAudio);
