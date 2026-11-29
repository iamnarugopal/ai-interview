/**
 * Voice & STT Provider Configuration
 *
 * Supported providers: "cartesia" | "elevenlabs"
 *
 * You can switch the active provider by:
 * 1. Changing ACTIVE_VOICE_PROVIDER constant below, OR
 * 2. Setting NEXT_PUBLIC_VOICE_PROVIDER="elevenlabs" or "cartesia" in your .env file
 */

export type VoiceProvider = "cartesia" | "elevenlabs";

// Toggle here manually: "cartesia" or "elevenlabs"
export const ACTIVE_VOICE_PROVIDER: VoiceProvider =
  (process.env.NEXT_PUBLIC_VOICE_PROVIDER as VoiceProvider) || "cartesia";
