// useMediaRecorderCore.ts

import { MediaDevicesState } from "@/types/video";
import { useCallback, useEffect, useRef, useState } from "react";

export const useMediaRecorderCore = () => {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const isCancelledRef = useRef(false);

  const selectedVideoDeviceRef = useRef<string | null>(null);
  const selectedAudioDeviceRef = useRef<string | null>(null);
  const initialPermissionHandledRef = useRef(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micLevelRafRef = useRef<number | null>(null);

  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDevicesState>({
    videoInputs: [],
    audioInputs: [],
  });

  const [selectedVideoDevice, setSelectedVideoDevice] = useState<string | null>(
    null,
  );

  const [selectedAudioDevice, setSelectedAudioDevice] = useState<string | null>(
    null,
  );

  const [isRecording, setIsRecording] = useState(false);
  const [isPermissionGranted, setIsPermissionGranted] = useState(false);

  const [micLevel, setMicLevel] = useState(0);
  const [isMicVerified, setIsMicVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setVideoDeviceSync = (deviceId: string) => {
    selectedVideoDeviceRef.current = deviceId;
    setSelectedVideoDevice(deviceId);
  };

  const setAudioDeviceSync = (deviceId: string) => {
    selectedAudioDeviceRef.current = deviceId;
    setSelectedAudioDevice(deviceId);
  };

  const getDevices = useCallback(async () => {
    const allDevices = await navigator.mediaDevices.enumerateDevices();

    const videoInputs = allDevices.filter((d) => d.kind === "videoinput");

    const audioInputs = allDevices.filter((d) => d.kind === "audioinput");

    setDevices({ videoInputs, audioInputs });

    return { videoInputs, audioInputs };
  }, []);

  useEffect(() => {
    if (devices.videoInputs.length && !selectedVideoDeviceRef.current) {
      setVideoDeviceSync(devices.videoInputs[0].deviceId);
    }
  }, [devices.videoInputs]);

  useEffect(() => {
    if (devices.audioInputs.length && !selectedAudioDeviceRef.current) {
      setAudioDeviceSync(devices.audioInputs[0].deviceId);
    }
  }, [devices.audioInputs]);

  const stopMicAnalysis = useCallback(() => {
    if (micLevelRafRef.current !== null) {
      cancelAnimationFrame(micLevelRafRef.current);
      micLevelRafRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    setMicLevel(0);
  }, []);

  const startMicAnalysis = useCallback(
    (mediaStream: MediaStream) => {
      stopMicAnalysis();

      try {
        const ctx = new AudioContext();
        const source = ctx.createMediaStreamSource(mediaStream);
        const analyser = ctx.createAnalyser();

        analyser.fftSize = 256;
        source.connect(analyser);

        audioContextRef.current = ctx;
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(dataArray);

          const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;

          const level = Math.min(100, Math.round((avg / 128) * 100));

          setMicLevel(level);

          if (level > 5) {
            setIsMicVerified(true);
          }

          micLevelRafRef.current = requestAnimationFrame(tick);
        };

        micLevelRafRef.current = requestAnimationFrame(tick);
      } catch {}
    },
    [stopMicAnalysis],
  );

  const getStream = useCallback(async (): Promise<MediaStream> => {
    setError(null);

    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: selectedVideoDeviceRef.current
          ? {
              deviceId: {
                exact: selectedVideoDeviceRef.current,
              },
            }
          : true,
        audio: selectedAudioDeviceRef.current
          ? {
              deviceId: {
                exact: selectedAudioDeviceRef.current,
              },
            }
          : true,
      });

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      streamRef.current = newStream;
      setStream(newStream);
      setIsPermissionGranted(true);

      await getDevices();
      startMicAnalysis(newStream);

      return newStream;
    } catch (err: unknown) {
      const domErr = err as DOMException;

      if (domErr.name === "NotAllowedError") {
        setError("Permission blocked. Please allow camera & microphone.");
      } else if (domErr.name === "NotFoundError") {
        setError("No camera or microphone found.");
      } else {
        setError("Something went wrong accessing media.");
      }

      throw err;
    }
  }, [getDevices, startMicAnalysis]);

  useEffect(() => {
    if (!isPermissionGranted) return;

    if (!initialPermissionHandledRef.current) {
      initialPermissionHandledRef.current = true;
      return;
    }

    if (!selectedVideoDeviceRef.current && !selectedAudioDeviceRef.current) {
      return;
    }

    getStream();
  }, [
    selectedVideoDevice,
    selectedAudioDevice,
    isPermissionGranted,
    getStream,
  ]);

  const startRecording = useCallback((): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      if (!streamRef.current) {
        reject(new Error("No active stream"));
        return;
      }

      isCancelledRef.current = false;
      chunksRef.current = [];
      setRecordedBlob(null);

      const mimeType =
        [
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm",
          "video/mp4",
        ].find((type) => MediaRecorder.isTypeSupported(type)) ?? "";

      const recorder = new MediaRecorder(
        streamRef.current,
        mimeType ? { mimeType } : undefined,
      );

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        if (isCancelledRef.current) {
          reject(new Error("Recording cancelled"));
          return;
        }

        const blob = new Blob(chunksRef.current, {
          type: mimeType || "video/webm",
        });

        setRecordedBlob(blob);
        resolve(blob);
      };

      recorder.onerror = (e) => reject(e);

      recorder.start(1000);

      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    });
  }, []);

  const stopRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    setIsRecording(false);
  }, []);

  const cancelRecording = useCallback(() => {
    isCancelledRef.current = true;

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    chunksRef.current = [];
    setRecordedBlob(null);
    setIsRecording(false);
  }, []);

  const getFile = useCallback(
    (filename = "recording.webm"): File | null => {
      if (!recordedBlob) return null;

      return new File([recordedBlob], filename, {
        type: recordedBlob.type,
      });
    },
    [recordedBlob],
  );

  const resetRecording = useCallback(() => {
    isCancelledRef.current = true;
    chunksRef.current = [];
    setRecordedBlob(null);
  }, []);

  const cleanup = useCallback(() => {
    cancelRecording();

    mediaRecorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());

      streamRef.current = null;
    }

    stopMicAnalysis();

    setStream(null);
    setIsPermissionGranted(false);
    setIsMicVerified(false);
    initialPermissionHandledRef.current = false;
  }, [cancelRecording, stopMicAnalysis]);

  return {
    stream,
    devices,
    selectedVideoDevice,
    selectedAudioDevice,
    setVideoDevice: setVideoDeviceSync,
    setAudioDevice: setAudioDeviceSync,
    isRecording,
    micLevel,
    isMicVerified,
    recordedBlob,
    startRecording,
    stopRecording,
    cancelRecording,
    resetRecording,
    getFile,
    getStream,
    cleanup,
    error,
  };
};
