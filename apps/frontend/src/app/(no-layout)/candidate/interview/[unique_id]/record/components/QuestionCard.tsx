"use client";

import {
  FaCircle,
  FaMicrophone,
  FaSpinner,
  FaVolumeHigh,
} from "react-icons/fa6";

import { Button } from "@/components/ui/button";

import { InterviewQuestion } from "@/types/candidate-interview";

interface QuestionCardProps {
  question: InterviewQuestion | null;

  isAISpeaking: boolean;

  isAudioLoading: boolean;

  canAnswer: boolean;

  isRecording: boolean;

  recordingTime: number;

  onAnswer: () => void | Promise<void>;
  isSubmittingAnswer: boolean;
  transcript: string;
  partialTranscript: string;
}

const QuestionCard = ({
  question,
  isAISpeaking,
  isAudioLoading,
  canAnswer,
  isRecording,
  recordingTime,
  onAnswer,
  isSubmittingAnswer,
  transcript,
  partialTranscript,
}: QuestionCardProps) => {
  const isOutro = question?.type === "outro";

  return (
    <div className="flex min-w-0 flex-col lg:border-l lg:pl-8">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
        {isOutro ? "Closing" : `Question ${question?.sequence ?? ""}`}
      </p>

      <h2 className="max-w-3xl text-lg font-medium leading-relaxed tracking-tight text-gray-950">
        {question?.text || "Preparing your interview..."}
      </h2>

      <p className="mt-4 max-w-2xl text-sm leading-6 text-gray-500">
        {isOutro
          ? "Please listen to the closing message. You'll be redirected shortly."
          : isAISpeaking
            ? "Listen carefully to the complete question."
            : canAnswer
              ? "You can start answering whenever you're ready."
              : "The AI is preparing your question."}
      </p>

      {(isRecording || isSubmittingAnswer) && (
        <>
          {isRecording && (
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <FaCircle className="animate-pulse text-red-500" />
              <span className="font-medium text-red-600">Recording...</span>
              <span className="ml-auto font-mono text-red-500">
                {recordingTime}s
              </span>
            </div>
          )}

          <div className="mt-4 rounded-xl border bg-gray-50 p-4">
            <div className="mb-2 flex items-center gap-2">
              <FaMicrophone />
              <span className="text-sm font-medium">
                {isSubmittingAnswer ? "Your Answer" : "Live Transcript"}
              </span>
            </div>

            <p className="min-h-20 whitespace-pre-wrap text-sm leading-6 text-gray-700">
              {transcript}

              {partialTranscript && (
                <span className="text-gray-400"> {partialTranscript}</span>
              )}

              {!transcript && !partialTranscript && (
                <span className="italic text-gray-400">Listening...</span>
              )}
            </p>
          </div>
        </>
      )}

      {!isOutro && (
        <div className="mt-7">
          <Button
            type="button"
            size="lg"
            disabled={
              !canAnswer || isAISpeaking || isAudioLoading || isSubmittingAnswer
            }
            className="rounded-full px-7"
            onClick={onAnswer}
          >
            {isSubmittingAnswer ? (
              <>
                <FaSpinner className="animate-spin" />
                Submitting...
              </>
            ) : isAudioLoading ? (
              <>
                <FaSpinner className="animate-spin" />
                Preparing...
              </>
            ) : isAISpeaking ? (
              <>
                <FaVolumeHigh />
                Listen to Question
              </>
            ) : isRecording ? (
              <>
                <FaCircle className="text-red-500 animate-pulse" />
                Submit Answer
              </>
            ) : (
              <>
                <FaMicrophone />
                Answer Now
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
};

export default QuestionCard;
