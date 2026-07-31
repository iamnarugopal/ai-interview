"use client";

import { useState } from "react";
import { useScribe } from "@elevenlabs/react";

export default function RealtimeSTTTest() {
  const [partialText, setPartialText] = useState("");
  const [finalText, setFinalText] = useState("");

  const scribe = useScribe({
    modelId: "scribe_v2_realtime",

    onPartialTranscript: (data) => {
      console.log("PARTIAL:", data.text);

      setPartialText(data.text);
    },

    onCommittedTranscript: (data) => {
      console.log("COMMITTED:", data.text);

      setFinalText((prev) => `${prev} ${data.text}`.trim());

      setPartialText("");
    },

    onError: (error) => {
      console.error("Scribe error:", error);
    },
  });

  const startTranscription = async () => {
    try {
      // Your own backend endpoint
      const response = await fetch(
        "http://localhost:5000/api/test/stt-realtime-token",
        {
          headers: {
            Authorization: `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6OCwiaWF0IjoxNzg1NDkzNTE3LCJleHAiOjE3ODgwODU1MTd9.k2nxW2veeFejYnXj1tCekUuksupIM9Woxyto0Ts_-_U`,
          },
        },
      );

      const result = await response.json();

      const token = result.data.token;

      console.log("Got single-use token");

      await scribe.connect({
        token,
        microphone: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
    } catch (error) {
      console.error("Failed to start transcription:", error);
    }
  };

  const stopTranscription = async () => {
    await scribe.disconnect();
  };

  return (
    <main className="mx-auto max-w-2xl p-10">
      <h1 className="mb-6 text-2xl font-semibold">Realtime STT Test</h1>

      <div className="mb-6 flex gap-3">
        <button
          onClick={startTranscription}
          disabled={scribe.isConnected}
          className="rounded-lg bg-black px-5 py-3 text-white disabled:opacity-50"
        >
          Start Listening
        </button>

        <button
          onClick={stopTranscription}
          disabled={!scribe.isConnected}
          className="rounded-lg border px-5 py-3 disabled:opacity-50"
        >
          Stop
        </button>
      </div>

      <div className="mb-6">
        <strong>Status:</strong>{" "}
        {scribe.isConnected ? "Listening..." : "Disconnected"}
      </div>

      <div className="rounded-xl border p-5">
        <p className="mb-2 text-sm text-gray-500">Live transcript</p>

        <p className="min-h-20 text-lg">
          {finalText}

          {partialText && <span className="text-gray-400"> {partialText}</span>}
        </p>
      </div>
    </main>
  );
}
