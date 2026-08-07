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
    <div className="flex min-w-0 flex-col lg:border-l lg:border-white/8 lg:pl-8">
      <p className="mb-3 text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
        {isOutro ? "Closing" : `Question ${question?.sequence ?? ""}`}
      </p>

      <h2 className="max-w-3xl text-lg leading-relaxed font-medium tracking-tight text-slate-50">
        {question?.text || "Preparing your interview..."}
      </h2>

      <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-400">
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
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
              <FaCircle className="animate-pulse text-destructive" />
              <span className="font-medium text-destructive">Recording...</span>
              <span className="ml-auto font-mono text-destructive/80">
                {recordingTime}s
              </span>
            </div>
          )}

          <div className="mt-4 rounded-xl border border-white/8 bg-white/3 p-4">
            <div className="mb-2 flex items-center gap-2 text-slate-300">
              <FaMicrophone />
              <span className="text-sm font-medium">
                {isSubmittingAnswer ? "Your answer" : "Live transcript"}
              </span>
            </div>

            <p className="min-h-20 whitespace-pre-wrap text-sm leading-6 text-slate-300">
              {transcript}
              {partialTranscript && (
                <span className="text-slate-500"> {partialTranscript}</span>
              )}
              {!transcript && !partialTranscript && (
                <span className="italic text-slate-500">Listening...</span>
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
            className="px-7"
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
                Listen to question
              </>
            ) : isRecording ? (
              <>
                <FaCircle className="animate-pulse text-destructive" />
                Submit answer
              </>
            ) : (
              <>
                <FaMicrophone />
                Answer now
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
};

export default QuestionCard;
