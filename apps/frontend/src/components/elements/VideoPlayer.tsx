"use client";
import "@videojs/react/video/minimal-skin.css";
import { createPlayer, videoFeatures } from "@videojs/react";
import { MinimalVideoSkin } from "@videojs/react/video";
import { Video } from "@videojs/react/video";
// import { HlsVideo } from "@videojs/react/media/hls-video";
import { HlsJsVideo as HlsVideo } from "@videojs/react/media/hlsjs-video";
import { isBlob, isHls } from "@/utils/video";

const Player = createPlayer({ features: videoFeatures });

// interface MyPlayerProps extends React.ComponentProps<typeof Video> {
//   src: string;
// }

interface MyPlayerProps {
  src: string;
  autoPlay?: boolean;
  muted?: boolean;
  controls?: boolean;
  loop?: boolean;
  poster?: string;
  preload?: "auto" | "metadata" | "none";
  onEnded?: () => void;
  className?: string;
}

export const VideoPlayer = ({ src, ...props }: MyPlayerProps) => {
  const renderVideo = () => {
    if (!src) return null;

    if (isBlob(src) || !isHls(src)) {
      return <Video src={src} playsInline {...props} />;
    }

    return <HlsVideo src={src} playsInline {...props} />;
  };

  return (
    <Player.Provider>
      <MinimalVideoSkin>{renderVideo()}</MinimalVideoSkin>
    </Player.Provider>
  );
};
