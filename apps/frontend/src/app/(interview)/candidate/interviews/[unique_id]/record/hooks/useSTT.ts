import { ACTIVE_VOICE_PROVIDER, VoiceProvider } from "@/config/voice.config";
import { useCartesiaSTT } from "./useCartesiaSTT";
import { useElevenLabsSTT } from "./useElevenLabsSTT";

interface Props {
  sessionUniqueId: string;
  streamRef: React.RefObject<MediaStream | null>;
  /**
   * Optional provider override. Defaults to ACTIVE_VOICE_PROVIDER from voice.config.ts.
   * Can be "cartesia" or "elevenlabs".
   */
  provider?: VoiceProvider;
}

export interface STTHookResult {
  transcript: string;
  partialTranscript: string;
  isListening: boolean;
  start: () => Promise<void>;
  stop: () => Promise<string>;
  reset: () => void;
}

/**
 * Unified STT Hook that delegates to either Cartesia STT or ElevenLabs STT.
 *
 * To toggle between Cartesia and ElevenLabs:
 * - Update `ACTIVE_VOICE_PROVIDER` in `src/config/voice.config.ts`, or
 * - Set `NEXT_PUBLIC_VOICE_PROVIDER="elevenlabs"` or `"cartesia"` in your `.env.local` file.
 */
export const useSTT = ({
  sessionUniqueId,
  streamRef,
  provider = ACTIVE_VOICE_PROVIDER,
}: Props): STTHookResult => {
  const cartesia = useCartesiaSTT({ sessionUniqueId, streamRef });
  const elevenlabs = useElevenLabsSTT({ sessionUniqueId, streamRef });

  if (provider === "elevenlabs") {
    return {
      transcript: elevenlabs.transcript,
      partialTranscript: elevenlabs.partialTranscript,
      isListening: elevenlabs.isListening,
      start: elevenlabs.start,
      stop: elevenlabs.stop,
      reset: elevenlabs.reset,
    };
  }

  return {
    transcript: cartesia.transcript,
    partialTranscript: cartesia.partialTranscript,
    isListening: cartesia.isListening,
    start: cartesia.start,
    stop: cartesia.stop,
    reset: cartesia.reset,
  };
};
