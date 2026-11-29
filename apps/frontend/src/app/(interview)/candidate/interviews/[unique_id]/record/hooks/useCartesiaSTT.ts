import { useCallback, useEffect, useRef, useState } from "react";
import { getAccessToken } from "@/services/baseRTK";
import { createCartesiaSttSocket } from "@/services/cartesiaStt";

interface Props {
  sessionUniqueId: string;
  streamRef: React.RefObject<MediaStream | null>;
}

const SAMPLE_RATE = 16000;

export const useCartesiaSTT = ({ sessionUniqueId, streamRef }: Props) => {
  const [transcript, setTranscript] = useState("");
  const [partialTranscript, setPartialTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);

  const transcriptRef = useRef("");
  const partialTranscriptRef = useRef("");

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);

  const sendingRef = useRef(false);

  const encodePCM16 = useCallback((input: Float32Array) => {
    const pcm = new Int16Array(input.length);

    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      pcm[i] = s < 0 ? s * 32768 : s * 32767;
    }

    return pcm.buffer;
  }, []);

  const stopAudio = useCallback(() => {
    sendingRef.current = false;

    if (workletNodeRef.current) {
      workletNodeRef.current.port.onmessage = null;
      workletNodeRef.current.disconnect();
      workletNodeRef.current = null;
    }

    sourceRef.current?.disconnect();
    sourceRef.current = null;

    if (
      audioContextRef.current &&
      audioContextRef.current.state !== "closed"
    ) {
      audioContextRef.current.close().catch(() => {});
    }

    audioContextRef.current = null;
  }, []);

  const startAudio = useCallback(async () => {
    const activeStream = streamRef.current;

    if (!activeStream) {
      throw new Error("No active stream to tap for STT.");
    }

    const audioContext = new AudioContext({
      sampleRate: SAMPLE_RATE,
    });

    await audioContext.audioWorklet.addModule("/pcm-audio-processor.js");

    const audioOnlyStream = new MediaStream(activeStream.getAudioTracks());
    const source = audioContext.createMediaStreamSource(audioOnlyStream);
    const workletNode = new AudioWorkletNode(
      audioContext,
      "pcm-audio-processor",
    );

    workletNode.port.onmessage = (event: MessageEvent<Float32Array>) => {
      if (!sendingRef.current) return;

      const pcmBuffer = encodePCM16(event.data);
      const socket = socketRef.current;

      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(pcmBuffer);
      }
    };

    source.connect(workletNode);
    workletNode.connect(audioContext.destination);

    audioContextRef.current = audioContext;
    sourceRef.current = source;
    workletNodeRef.current = workletNode;

    sendingRef.current = true;
  }, [streamRef, encodePCM16]);

  const start = useCallback(async () => {
    transcriptRef.current = "";
    partialTranscriptRef.current = "";

    setTranscript("");
    setPartialTranscript("");

    if (!sessionUniqueId) {
      return;
    }

    const accessToken = await getAccessToken();

    if (!accessToken) {
      console.error("[Cartesia STT] missing access token");
      return;
    }

    const socket = createCartesiaSttSocket(sessionUniqueId, accessToken);
    socketRef.current = socket;

    socket.onopen = async () => {
      console.log("[Cartesia STT] socket open");
      setIsListening(true);

      try {
        await startAudio();
      } catch (error) {
        console.error("[Cartesia STT] failed to start audio", error);
        socket.close();
      }
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("[Cartesia STT message]", data);

        // Turn-based events (ink-2 / turns API)
        if (data.type === "turn.update" || data.type === "turn.eager_end") {
          const text = data.transcript ?? data.text ?? "";
          partialTranscriptRef.current = text;
          setPartialTranscript(text);
        } else if (data.type === "turn.end") {
          const text =
            data.transcript ?? data.text ?? partialTranscriptRef.current ?? "";

          if (text.trim()) {
            const next = transcriptRef.current
              ? `${transcriptRef.current} ${text.trim()}`
              : text.trim();

            transcriptRef.current = next;
            setTranscript(next);
            setPartialTranscript("");
            partialTranscriptRef.current = "";
          }
        }
        // Streaming transcript events (ink-whisper / streaming API)
        else if (data.type === "transcript") {
          const text = data.text ?? data.transcript ?? "";
          if (data.is_final) {
            if (text.trim()) {
              const next = transcriptRef.current
                ? `${transcriptRef.current} ${text.trim()}`
                : text.trim();

              transcriptRef.current = next;
              setTranscript(next);
              setPartialTranscript("");
              partialTranscriptRef.current = "";
            }
          } else {
            partialTranscriptRef.current = text;
            setPartialTranscript(text);
          }
        } else if (data.type === "error") {
          console.error("[Cartesia STT server error]", JSON.stringify(data));
        }
      } catch (error) {
        console.error("[Cartesia STT] invalid message", error);
      }
    };

    socket.onerror = (error) => {
      console.error("[Cartesia STT] socket error", error);
    };

    socket.onclose = () => {
      console.log("[Cartesia STT] socket closed");
      setIsListening(false);
      stopAudio();
    };
  }, [sessionUniqueId, startAudio, stopAudio]);

  const stop = useCallback(async (): Promise<string> => {
    sendingRef.current = false;
    stopAudio();

    // If there is any remaining partial text, commit it
    if (partialTranscriptRef.current.trim()) {
      const remaining = partialTranscriptRef.current.trim();
      const next = transcriptRef.current
        ? `${transcriptRef.current} ${remaining}`
        : remaining;
      transcriptRef.current = next;
      setTranscript(next);
      setPartialTranscript("");
      partialTranscriptRef.current = "";
    }

    // Brief delay to allow in-flight socket packets to complete
    await new Promise((resolve) => setTimeout(resolve, 100));

    const socket = socketRef.current;
    if (socket) {
      if (socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
      socketRef.current = null;
    }

    setIsListening(false);
    console.log("[Cartesia STT] final transcript:", transcriptRef.current);
    return transcriptRef.current;
  }, [stopAudio]);

  const reset = useCallback(() => {
    setTranscript("");
    setPartialTranscript("");
    transcriptRef.current = "";
    partialTranscriptRef.current = "";
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();

      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [stopAudio]);

  return {
    transcript,
    partialTranscript,
    isListening,
    start,
    stop,
    reset,
  };
};