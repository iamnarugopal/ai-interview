import { useCallback, useEffect, useRef, useState } from "react";
import { useScribe, AudioFormat } from "@elevenlabs/react";
import { useGetSttTokenMutation } from "@/services/candidateInterview";

interface Props {
  sessionUniqueId: string;
  streamRef: React.RefObject<MediaStream | null>;
}

const SAMPLE_RATE = 16000;

const encodePCM16Base64 = (input: Float32Array): string => {
  const pcm = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    pcm[i] = s < 0 ? s * 32768 : s * 32767;
  }
  const bytes = new Uint8Array(pcm.buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

export const useElevenLabsSTT = ({ sessionUniqueId, streamRef }: Props) => {
  const [getToken] = useGetSttTokenMutation();

  const [transcript, setTranscript] = useState("");
  const [partialTranscript, setPartialTranscript] = useState("");

  const transcriptRef = useRef("");
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const sendingRef = useRef(false);
  const startTapRef = useRef<(() => Promise<void>) | null>(null);

  // Resolver for whoever is currently awaiting a commit to land.
  const commitWaiterRef = useRef<(() => void) | null>(null);

  const scribe = useScribe({
    modelId: "scribe_v2_realtime",
    languageCode: "eng",

    onConnect: () => {
      console.log("[STT] socket open");
      startTapRef.current?.();
    },

    onDisconnect: () => {
      console.log("[STT] socket closed");
    },

    onPartialTranscript(data) {
      console.log("[STT] partial:", data.text);
      setPartialTranscript(data.text);
    },

    onCommittedTranscript(data) {
      console.log("[STT] committed:", data.text);

      // Update the ref synchronously, right here — not inside setState's updater.
      const next = transcriptRef.current
        ? `${transcriptRef.current} ${data.text}`
        : data.text;

      transcriptRef.current = next;

      // Now update React state for the UI — plain value, not a functional updater.
      setTranscript(next);
      setPartialTranscript("");

      commitWaiterRef.current?.();
      commitWaiterRef.current = null;
    },

    onError(error) {
      console.error(error);
      // Don't leave stop() hanging forever if an error interrupts the commit.
      commitWaiterRef.current?.();
      commitWaiterRef.current = null;
    },
  });

  const stopTap = useCallback(() => {
    if (workletNodeRef.current) {
      workletNodeRef.current.port.onmessage = null;
      workletNodeRef.current.disconnect();
      workletNodeRef.current = null;
    }

    sourceRef.current?.disconnect();
    sourceRef.current = null;

    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {});
    }
    audioContextRef.current = null;
  }, []);

  const startTap = useCallback(async () => {
    const activeStream = streamRef.current;

    if (!activeStream) {
      throw new Error("No active stream to tap for STT.");
    }

    const audioTrack = activeStream.getAudioTracks()[0];
    console.log("[STT] audio track settings:", audioTrack?.getSettings());

    const audioContext = new AudioContext({ sampleRate: SAMPLE_RATE });

    await audioContext.audioWorklet.addModule("/pcm-audio-processor.js");

    const audioOnlyStream = new MediaStream(activeStream.getAudioTracks());
    const source = audioContext.createMediaStreamSource(audioOnlyStream);
    const workletNode = new AudioWorkletNode(
      audioContext,
      "pcm-audio-processor",
    );

    workletNode.port.onmessage = (event: MessageEvent<Float32Array>) => {
      if (!sendingRef.current) return;

      const base64 = encodePCM16Base64(event.data);

      try {
        scribe.sendAudio(base64);
      } catch (err) {
        console.warn("Dropped audio chunk, socket not ready:", err);
      }
    };

    source.connect(workletNode);
    workletNode.connect(audioContext.destination);

    audioContextRef.current = audioContext;
    sourceRef.current = source;
    workletNodeRef.current = workletNode;
    sendingRef.current = true;
  }, [streamRef, scribe]);

  useEffect(() => {
    startTapRef.current = startTap;
  }, [startTap]);

  const start = useCallback(async () => {
    transcriptRef.current = "";

    const response = await getToken(sessionUniqueId).unwrap();

    if (!response.data) {
      throw new Error("Unable to get STT token");
    }

    await scribe.connect({
      token: response.data.token,
      audioFormat: AudioFormat.PCM_16000,
      sampleRate: SAMPLE_RATE,
      languageCode: "eng",
    });
  }, [getToken, sessionUniqueId, scribe]);

  const stop = useCallback(async (): Promise<string> => {
    sendingRef.current = false;

    await new Promise((resolve) => setTimeout(resolve, 0));

    stopTap();

    // If there's an in-flight partial, commit it and actually wait
    // for onCommittedTranscript to fire — not a guessed delay.
    if (partialTranscript || !transcriptRef.current) {
      try {
        const commitPromise = new Promise<void>((resolve) => {
          commitWaiterRef.current = resolve;
        });

        scribe.commit();

        // Wait for the real event, capped at 2s so we never hang forever
        // (e.g. if there was genuinely nothing to commit).
        await Promise.race([
          commitPromise,
          new Promise((resolve) => setTimeout(resolve, 2000)),
        ]);
      } catch (err) {
        console.warn("Commit failed:", err);
      } finally {
        commitWaiterRef.current = null;
      }
    }

    await scribe.disconnect();

    console.log("[STT] final transcript on submit:", transcriptRef.current);

    return transcriptRef.current;
  }, [scribe, stopTap, partialTranscript]);

  const reset = useCallback(() => {
    setTranscript("");
    setPartialTranscript("");
    transcriptRef.current = "";
  }, []);

  return {
    transcript,
    partialTranscript,
    isListening: scribe.isConnected,
    start,
    stop,
    reset,
    scribe,
  };
};
