import { Cartesia } from "@cartesia/cartesia-js";
import WebSocket from "ws";

export default function cartesiaService(app) {
  const cartesia = new Cartesia({
    apiKey: app.config.CARTESIA_API_KEY,
  });

  const service = {
    textToSpeech: async (text) => {
      if (!text?.trim()) {
        const error = new Error("Text is required for text-to-speech");
        error.statusCode = 400;
        throw error;
      }

      try {
        const modelId = app.config.CARTESIA_MODEL || "sonic-3";
        const voiceId = app.config.CARTESIA_VOICE_ID;

        const response = await cartesia.tts.generate({
          model_id: modelId,
          transcript: text.trim(),
          voice: {
            id: voiceId,
          },
          output_format: {
            container: "mp3",
            sample_rate: 44100,
            bit_rate: 128000,
          },
        });

        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer);
      } catch (error) {
        app.log.error(error, "Cartesia TTS error");
        throw error;
      }
    },

    createRealtimeSTT: (options = {}) => {
      const mode = options.mode || "turns"; // "turns" or "streaming"
      const path = mode === "turns" ? "/stt/turns/websocket" : "/stt/websocket";

      const url = new URL(`wss://api.cartesia.ai${path}`);

      const defaultModel = mode === "turns" ? "ink-2" : "ink-whisper";
      url.searchParams.set("model", options.model || defaultModel);
      if (options.language) {
        url.searchParams.set("language", options.language);
      }
      url.searchParams.set("encoding", options.encoding || "pcm_s16le");
      url.searchParams.set("sample_rate", String(options.sample_rate || 16000));
      url.searchParams.set("cartesia_version", "2026-08-14");

      const ws = new WebSocket(url.toString(), {
        headers: {
          "X-API-Key": app.config.CARTESIA_API_KEY,
          Authorization: `Bearer ${app.config.CARTESIA_API_KEY}`,
          "Cartesia-Version": "2026-08-14",
        },
      });

      return ws;
    },
  };

  return service;
}
