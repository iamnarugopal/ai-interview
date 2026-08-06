"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { toast } from "react-toastify";

import { useGetQuestionAudioMutation } from "@/services/candidateInterview";
import { getCachedAudio, saveCachedAudio } from "@/utils/audio-cache";

interface PlayQuestionAudioParams {
  sessionUniqueId: string;

  questionUniqueId: string;
}

interface UseQuestionAudioProps {
  onAudioEnded?: () => void;
}

export const useQuestionAudio = ({
  onAudioEnded,
}: UseQuestionAudioProps = {}) => {
  const [getQuestionAudio] = useGetQuestionAudioMutation();

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const audioUrlRef = useRef<string | null>(null);

  const [isAISpeaking, setIsAISpeaking] = useState(false);

  const [isAudioLoading, setIsAudioLoading] = useState(false);

  const [canAnswer, setCanAnswer] = useState(false);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;

    if (audio) {
      audio.pause();

      audio.removeAttribute("src");

      audio.load();
    }

    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);

      audioUrlRef.current = null;
    }

    setIsAISpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const playQuestion = useCallback(
    async ({ sessionUniqueId, questionUniqueId }: PlayQuestionAudioParams) => {
      try {
        setIsAudioLoading(true);
        setIsAISpeaking(false);
        setCanAnswer(false);

        stopAudio();

        let audio = audioRef.current;

        for (let i = 0; i < 20 && !audio; i++) {
          await new Promise((resolve) => setTimeout(resolve, 50));
          audio = audioRef.current;
        }

        if (!audio) {
          throw new Error("Audio element not found.");
        }

        let audioUrl: string;

        const cachedBlob = await getCachedAudio(questionUniqueId);

        if (cachedBlob) {
          console.log("✅ Playing cached question");

          audioUrl = URL.createObjectURL(cachedBlob);
        } else {
          console.log("⬇️ Fetching question audio");

          const remoteUrl = await getQuestionAudio({
            sessionUniqueId,
            questionUniqueId,
          }).unwrap();

          if (!remoteUrl) {
            throw new Error("Question audio was not returned.");
          }

          const blob = await fetch(remoteUrl).then((r) => r.blob());

          await saveCachedAudio(questionUniqueId, blob);

          audioUrl = URL.createObjectURL(blob);
        }

        audioUrlRef.current = audioUrl;

        audio.src = audioUrl;

        audio.load();

        await audio.play();
      } catch (error) {
        console.error(error);

        setIsAISpeaking(false);

        setCanAnswer(true);

        toast.error(
          "Unable to play question audio. Please read the question and continue.",
        );
      } finally {
        setIsAudioLoading(false);
      }
    },
    [getQuestionAudio, stopAudio],
  );

  const handleLoadStart = useCallback(() => {
    setIsAudioLoading(true);
  }, []);

  const handleCanPlay = useCallback(() => {
    setIsAudioLoading(false);
  }, []);

  const handlePlay = useCallback(() => {
    setIsAISpeaking(true);

    setCanAnswer(false);
  }, []);

  const handleEnded = useCallback(() => {
    setIsAISpeaking(false);

    setCanAnswer(true);

    onAudioEnded?.();
  }, [onAudioEnded]);

  const handleError = useCallback(() => {
    setIsAISpeaking(false);

    setIsAudioLoading(false);

    setCanAnswer(true);

    toast.error("Unable to play question audio.");
  }, []);

  const playCurrentQuestion = useCallback(
    async (sessionUniqueId?: string, questionUniqueId?: string) => {
      if (!sessionUniqueId || !questionUniqueId) {
        return;
      }

      await playQuestion({
        sessionUniqueId,
        questionUniqueId,
      });
    },
    [playQuestion],
  );

  return {
    audioRef,

    isAISpeaking,

    isAudioLoading,

    canAnswer,

    playQuestion,

    playCurrentQuestion,

    stopAudio,

    handleLoadStart,

    handleCanPlay,

    handlePlay,

    handleEnded,

    handleError,
  };
};
