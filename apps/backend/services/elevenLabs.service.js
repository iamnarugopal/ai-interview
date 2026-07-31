import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

export default function elevenLabsService(app) {
  const elevenlabs = new ElevenLabsClient({
    apiKey: app.config.ELEVENLABS_API_KEY,
  });

  const service = {
    textToSpeech: async (text) => {
      if (!text?.trim()) {
        const error = new Error("Text is required for text-to-speech");
        error.statusCode = 400;
        throw error;
      }

      try {
        const audio = await elevenlabs.textToSpeech.convert(
          app.config.ELEVENLABS_VOICE_ID,
          {
            text: text.trim(),
            modelId: "eleven_flash_v2_5",
            outputFormat: "mp3_44100_128",
          },
        );

        const chunks = [];

        for await (const chunk of audio) {
          chunks.push(Buffer.from(chunk));
        }

        return Buffer.concat(chunks);
      } catch (error) {
        app.log.error(error, "ElevenLabs TTS error");
        throw error;
      }
    },
    createRealtimeSTTToken: async () => {
      try {
        const token =
          await elevenlabs.tokens.singleUse.create("realtime_scribe");

        return token;
      } catch (error) {
        app.log.error(error, "ElevenLabs STT token error");
        throw error;
      }
    },
  };

  return service;
}
