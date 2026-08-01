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

  onAnswer: () => void;

  isSubmittingAnswer: boolean;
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
}: QuestionCardProps) => {
  return (
    <div className="flex min-w-0 flex-col justify-center lg:border-l lg:pl-8">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
        Question {question?.sequence ?? ""}
      </p>

      <h2 className="max-w-3xl text-2xl font-medium leading-relaxed tracking-tight text-gray-950">
        {question?.text || "Preparing your interview..."}
      </h2>

      <p className="mt-4 max-w-2xl text-sm leading-6 text-gray-500">
        {isAISpeaking
          ? "Listen carefully to the complete question."
          : canAnswer
            ? "You can start answering whenever you're ready."
            : "The AI is preparing your question."}
      </p>

      {isRecording && (
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <FaCircle className="animate-pulse text-red-500" />

          <span className="font-medium text-red-600">Recording...</span>

          <span className="ml-auto font-mono text-red-500">
            {recordingTime}s
          </span>
        </div>
      )}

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
    </div>
  );
};

export default QuestionCard;
