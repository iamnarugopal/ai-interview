import { MediaDevicesState } from "@/types/video";
import { useCallback, useEffect, useRef, useState } from "react";

interface GetStreamOptions {
  videoDeviceId?: string;
  audioDeviceId?: string;
}

type RecordingMode = "video" | "audio";

interface StartRecordingOptions {
  mode?: RecordingMode;

  mimeType?: string;

  /**
   * Emits blob every X milliseconds.
   * Example:
   * 30000 = every 30 seconds
   */
  timeslice?: number;

  /**
   * Called whenever MediaRecorder emits data.
   * Useful for interview chunk upload.
   */
  onDataAvailable?: (blob: Blob) => void;
}

interface UseMediaRecorderCoreProps {
  externalStreamRef?: React.RefObject<MediaStream | null>;
}

export const useMediaRecorderCore = ({
  externalStreamRef,
}: UseMediaRecorderCoreProps = {}) => {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingModeRef = useRef<RecordingMode>("video");
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const isCancelledRef = useRef(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micLevelRafRef = useRef<number | null>(null);

  const selectedVideoDeviceRef = useRef<string | null>(null);
  const selectedAudioDeviceRef = useRef<string | null>(null);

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

  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);

  const [isRecording, setIsRecording] = useState(false);

  const [micLevel, setMicLevel] = useState(0);
  const [isMicVerified, setIsMicVerified] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // ---------------------------------------------------------
  // Devices
  // ---------------------------------------------------------

  const getDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      throw new Error("Media devices are not supported.");
    }

    const allDevices = await navigator.mediaDevices.enumerateDevices();

    const videoInputs = allDevices.filter(
      (device) => device.kind === "videoinput",
    );

    const audioInputs = allDevices.filter(
      (device) => device.kind === "audioinput",
    );

    setDevices({
      videoInputs,
      audioInputs,
    });

    return {
      videoInputs,
      audioInputs,
    };
  }, []);

  // ---------------------------------------------------------
  // Stop microphone analyser
  // ---------------------------------------------------------

  const stopMicAnalysis = useCallback(() => {
    if (micLevelRafRef.current !== null) {
      cancelAnimationFrame(micLevelRafRef.current);
      micLevelRafRef.current = null;
    }

    analyserRef.current?.disconnect();
    analyserRef.current = null;

    const context = audioContextRef.current;

    audioContextRef.current = null;

    if (context && context.state !== "closed") {
      context.close().catch(() => {});
    }

    setMicLevel(0);
  }, []);

  // ---------------------------------------------------------
  // Microphone analyser
  // ---------------------------------------------------------

  const startMicAnalysis = useCallback(
    async (mediaStream: MediaStream) => {
      stopMicAnalysis();

      setMicLevel(0);
      setIsMicVerified(false);

      const audioTrack = mediaStream.getAudioTracks()[0];

      if (!audioTrack) {
        setError("No microphone audio track found.");
        return;
      }

      try {
        const AudioContextClass =
          window.AudioContext ||
          (
            window as typeof window & {
              webkitAudioContext?: typeof AudioContext;
            }
          ).webkitAudioContext;

        if (!AudioContextClass) {
          setError("Audio analysis is not supported by this browser.");
          return;
        }

        const audioContext = new AudioContextClass();

        if (audioContext.state === "suspended") {
          await audioContext.resume();
        }

        const source = audioContext.createMediaStreamSource(mediaStream);

        const analyser = audioContext.createAnalyser();

        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.8;

        source.connect(analyser);

        audioContextRef.current = audioContext;
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const detectMicrophone = () => {
          if (!analyserRef.current || audioContext.state === "closed") {
            return;
          }

          analyser.getByteFrequencyData(dataArray);

          let sum = 0;

          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }

          const average = sum / dataArray.length;

          // Convert microphone volume into 0 → 100
          const level = Math.min(100, Math.round((average / 100) * 100));

          setMicLevel(level);

          // Candidate actually spoke
          if (level > 5) {
            setIsMicVerified(true);
          }

          micLevelRafRef.current = requestAnimationFrame(detectMicrophone);
        };

        detectMicrophone();
      } catch (error) {
        console.error("Microphone analyser error:", error);

        setError("Unable to test microphone.");
      }
    },
    [stopMicAnalysis],
  );

  // ---------------------------------------------------------
  // Stop current stream
  // ---------------------------------------------------------

  const stopCurrentStream = useCallback(() => {
    if (externalStreamRef) {
      return;
    }

    if (!streamRef.current) return;

    streamRef.current.getTracks().forEach((track) => {
      track.stop();
    });

    streamRef.current = null;

    setStream(null);
  }, [externalStreamRef]);

  const getRecordingStream = useCallback(
    (mode: RecordingMode): MediaStream => {
      const activeStream = externalStreamRef?.current ?? streamRef.current;

      if (!activeStream) {
        throw new Error("No active stream.");
      }

      if (mode === "audio") {
        return new MediaStream(activeStream.getAudioTracks());
      }

      return activeStream;
    },
    [externalStreamRef],
  );

  const getSupportedVideoMimeType = () => {
    return (
      [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ].find(MediaRecorder.isTypeSupported) || ""
    );
  };

  const getSupportedAudioMimeType = () => {
    return (
      ["audio/webm;codecs=opus", "audio/webm"].find(
        MediaRecorder.isTypeSupported,
      ) || ""
    );
  };

  // ---------------------------------------------------------
  // Get stream
  // ---------------------------------------------------------

  const getStream = useCallback(
    async (options: GetStreamOptions = {}): Promise<MediaStream> => {
      if (externalStreamRef?.current) {
        return externalStreamRef.current;
      }
      setError(null);

      const videoDeviceId =
        options.videoDeviceId || selectedVideoDeviceRef.current;

      const audioDeviceId =
        options.audioDeviceId || selectedAudioDeviceRef.current;

      try {
        /*
         * Stop analyser BEFORE replacing the stream.
         */
        stopMicAnalysis();

        if (!externalStreamRef) {
          stopCurrentStream();
        }

        setIsMicVerified(false);
        setMicLevel(0);

        const constraints: MediaStreamConstraints = {
          video: videoDeviceId
            ? {
                deviceId: {
                  exact: videoDeviceId,
                },
              }
            : true,

          audio: audioDeviceId
            ? {
                deviceId: {
                  exact: audioDeviceId,
                },

                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              }
            : {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
        };

        const newStream =
          await navigator.mediaDevices.getUserMedia(constraints);

        streamRef.current = newStream;
        setStream(newStream);

        /*
         * Once permission is granted, device labels become
         * available.
         */
        const availableDevices = await getDevices();

        const actualVideoTrack = newStream.getVideoTracks()[0];

        const actualAudioTrack = newStream.getAudioTracks()[0];

        /*
         * Browser may choose the default device on the first
         * permission request.
         */
        const actualVideoDeviceId =
          actualVideoTrack?.getSettings().deviceId ||
          videoDeviceId ||
          availableDevices.videoInputs[0]?.deviceId ||
          null;

        const actualAudioDeviceId =
          actualAudioTrack?.getSettings().deviceId ||
          audioDeviceId ||
          availableDevices.audioInputs[0]?.deviceId ||
          null;

        selectedVideoDeviceRef.current = actualVideoDeviceId;

        selectedAudioDeviceRef.current = actualAudioDeviceId;

        setSelectedVideoDevice(actualVideoDeviceId);
        setSelectedAudioDevice(actualAudioDeviceId);

        await startMicAnalysis(newStream);

        return newStream;
      } catch (err: unknown) {
        const domError = err as DOMException;

        console.error("getUserMedia error:", domError);

        switch (domError.name) {
          case "NotAllowedError":
            setError(
              "Camera or microphone permission was blocked. Please allow access and try again.",
            );
            break;

          case "NotFoundError":
            setError("No camera or microphone was found.");
            break;

          case "NotReadableError":
            setError(
              "Your camera or microphone is being used by another application.",
            );
            break;

          case "OverconstrainedError":
            setError(
              "The selected camera or microphone is no longer available.",
            );
            break;

          case "SecurityError":
            setError("Camera and microphone require a secure connection.");
            break;

          default:
            setError("Unable to access your camera and microphone.");
        }

        throw err;
      }
    },
    [getDevices, startMicAnalysis, stopCurrentStream, stopMicAnalysis],
  );

  // ---------------------------------------------------------
  // Switch camera
  // ---------------------------------------------------------

  const setVideoDevice = useCallback(
    async (deviceId: string) => {
      selectedVideoDeviceRef.current = deviceId;
      setSelectedVideoDevice(deviceId);

      /*
       * Only restart if we already have permission/stream.
       */
      if (streamRef.current) {
        await getStream({
          videoDeviceId: deviceId,
          audioDeviceId: selectedAudioDeviceRef.current || undefined,
        });
      }
    },
    [getStream],
  );

  // ---------------------------------------------------------
  // Switch microphone
  // ---------------------------------------------------------

  const setAudioDevice = useCallback(
    async (deviceId: string) => {
      selectedAudioDeviceRef.current = deviceId;
      setSelectedAudioDevice(deviceId);

      if (streamRef.current) {
        await getStream({
          videoDeviceId: selectedVideoDeviceRef.current || undefined,
          audioDeviceId: deviceId,
        });
      }
    },
    [getStream],
  );

  // ---------------------------------------------------------
  // Recording
  // ---------------------------------------------------------

  const startRecording = useCallback(
    (options: StartRecordingOptions = {}) => {
      return new Promise<Blob>((resolve, reject) => {
        try {
          const {
            mode = "video",
            mimeType,
            timeslice,
            onDataAvailable,
          } = options;

          recordingModeRef.current = mode;

          const recordingStream = getRecordingStream(mode);

          chunksRef.current = [];
          isCancelledRef.current = false;

          setRecordedBlob(null);

          const recorder = new MediaRecorder(recordingStream, {
            mimeType:
              mimeType ||
              (mode === "audio"
                ? getSupportedAudioMimeType()
                : getSupportedVideoMimeType()),
          });

          mediaRecorderRef.current = recorder;

          recorder.onstart = () => {
            setIsRecording(true);
          };

          recorder.onerror = (event) => {
            console.error("MediaRecorder error:", event);

            setIsRecording(false);

            reject(new Error("Recording failed."));
          };

          recorder.ondataavailable = (event) => {
            if (!event.data || event.data.size === 0) {
              return;
            }

            chunksRef.current.push(event.data);

            onDataAvailable?.(event.data);
          };

          recorder.onstop = () => {
            setIsRecording(false);

            mediaRecorderRef.current = null;

            if (isCancelledRef.current) {
              reject(new Error("Recording cancelled."));
              return;
            }

            const blob = new Blob(chunksRef.current, {
              type:
                recorder.mimeType ||
                (mode === "audio" ? "audio/webm" : "video/webm"),
            });

            setRecordedBlob(blob);

            resolve(blob);
          };

          if (timeslice && timeslice > 0) {
            recorder.start(timeslice);
          } else {
            recorder.start();
          }
        } catch (error) {
          reject(error);
        }
      });
    },
    [getRecordingStream],
  );

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;

    if (!recorder) return;

    if (recorder.state !== "inactive") {
      recorder.stop();
    }
  }, []);

  const requestRecordingData = useCallback(() => {
    const recorder = mediaRecorderRef.current;

    if (!recorder) return;

    if (recorder.state === "recording") {
      recorder.requestData();
    }
  }, []);

  const cancelRecording = useCallback(() => {
    isCancelledRef.current = true;

    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }

    mediaRecorderRef.current = null;

    chunksRef.current = [];

    setRecordedBlob(null);

    setIsRecording(false);
  }, []);

  const resetRecording = useCallback(() => {
    chunksRef.current = [];

    isCancelledRef.current = false;

    setRecordedBlob(null);
  }, []);

  // ---------------------------------------------------------
  // File
  // ---------------------------------------------------------

  const getFile = useCallback(
    (filename = "recording.webm"): File | null => {
      if (!recordedBlob) return null;

      return new File([recordedBlob], filename, {
        type: recordedBlob.type,
      });
    },
    [recordedBlob],
  );

  // ---------------------------------------------------------
  // Cleanup
  // ---------------------------------------------------------

  const cleanup = useCallback(() => {
    cancelRecording();

    stopMicAnalysis();

    if (!externalStreamRef) {
      stopCurrentStream();
    }

    mediaRecorderRef.current = null;

    recordingModeRef.current = "video";

    chunksRef.current = [];

    setRecordedBlob(null);

    setIsRecording(false);

    setMicLevel(0);

    setIsMicVerified(false);

    setError(null);
  }, [cancelRecording, stopMicAnalysis, stopCurrentStream]);

  // ---------------------------------------------------------
  // Device plugged/unplugged
  // ---------------------------------------------------------

  useEffect(() => {
    if (!navigator.mediaDevices) return;

    const handleDeviceChange = () => {
      getDevices().catch(console.error);
    };

    navigator.mediaDevices.addEventListener("devicechange", handleDeviceChange);

    return () => {
      navigator.mediaDevices.removeEventListener(
        "devicechange",
        handleDeviceChange,
      );
    };
  }, [getDevices]);

  useEffect(() => {
    if (!externalStreamRef?.current) {
      return;
    }

    setStream(externalStreamRef.current);
  }, [externalStreamRef]);

  return {
    stream,
    devices,

    selectedVideoDevice,
    selectedAudioDevice,

    setVideoDevice,
    setAudioDevice,

    isRecording,

    micLevel,
    isMicVerified,

    recordedBlob,

    getStream,

    startRecording,
    stopRecording,

    requestRecordingData,

    cancelRecording,
    resetRecording,

    getFile,

    cleanup,

    error,
  };
};
