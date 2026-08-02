"use client";

import React from "react";

import { useSelector } from "react-redux";

import { FaSpinner } from "react-icons/fa6";

import { selectedDevices } from "@/store/reducers/common";

import { useGetCandidateInviteJobDetailQuery } from "@/services/candidate";

import { useInterviewFlow } from "./hooks/useInterviewFlow";

import HiddenAudio from "./components/HiddenAudio";
import InterviewHeader from "./components/InterviewHeader";
import StartInterview from "./components/StartInterview";
import AIInterviewer from "./components/AIInterviewer";
import QuestionCard from "./components/QuestionCard";
import CandidateCamera from "./components/CandidateCamera";
import InterviewTimer from "./components/InterviewTimer";
import { formatTime } from "@/utils/formatTime";

interface RecordProps {
  params: Promise<{
    unique_id: string;
  }>;
}

const Record = ({ params }: RecordProps) => {
  const { unique_id } = React.use(params);

  /**
   * ------------------------------------------------------------
   * Redux
   * ------------------------------------------------------------
   */

  const { videoDeviceId, audioDeviceId } = useSelector(selectedDevices);

  /**
   * ------------------------------------------------------------
   * Job Detail
   * ------------------------------------------------------------
   */

  const { data: jobDetail, isLoading: isJobDetailLoading } =
    useGetCandidateInviteJobDetailQuery(Number(unique_id));

  /**
   * ------------------------------------------------------------
   * Interview Flow
   * ------------------------------------------------------------
   */

  const { interview, audio, recorder, actions, stt } = useInterviewFlow({
    uniqueId: unique_id,
    videoDeviceId,
    audioDeviceId,
  });

  /**
   * ------------------------------------------------------------
   * Derived
   * ------------------------------------------------------------
   */

  const themeColor = jobDetail?.data?.jobDetail?.theme?.theme_color;

  const jobTitle = jobDetail?.data?.jobDetail?.title ?? "Interview";

  const companyName =
    jobDetail?.data?.jobDetail?.company?.organization_name ??
    jobDetail?.data?.jobDetail?.company?.first_name ??
    "";

  /**
   * ------------------------------------------------------------
   * Loading
   * ------------------------------------------------------------
   */

  if (isJobDetailLoading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <FaSpinner className="size-8 animate-spin" />
      </div>
    );
  }

  /**
   * ------------------------------------------------------------
   * Start Screen
   * ------------------------------------------------------------
   */

  if (!interview.interviewStarted) {
    return (
      <StartInterview
        jobTitle={jobTitle}
        companyName={companyName}
        themeColor={themeColor}
        loading={interview.isStarting}
        error={interview.startStatus === "error"}
        onStart={actions.startInterview}
      />
    );
  }

  /**
   * ------------------------------------------------------------
   * Interview
   * ------------------------------------------------------------
   */

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ---------------------------------------------------------
          Hidden Audio Player
          --------------------------------------------------------- */}

      <HiddenAudio
        audioRef={audio.audioRef}
        onLoadStart={audio.handleLoadStart}
        onCanPlay={audio.handleCanPlay}
        onPlay={audio.handlePlay}
        onEnded={audio.handleEnded}
        onError={audio.handleError}
      />

      {/* ---------------------------------------------------------
          Header
          --------------------------------------------------------- */}

      <InterviewHeader
        jobTitle={jobTitle}
        companyName={companyName}
        onEndInterview={interview.stopInterview}
      />

      {/* ---------------------------------------------------------
          Main
          --------------------------------------------------------- */}

      <main className="container py-6 lg:py-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* =====================================================
              LEFT
              ===================================================== */}

          <section className="flex min-h-162.5 flex-col rounded-2xl border bg-white shadow-sm">
            <div className="border-b px-6 py-4 sm:px-8">
              <div className="flex items-center gap-2">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-400 opacity-75" />

                  <span className="relative inline-flex size-2 rounded-full bg-green-500" />
                </span>

                <span className="text-sm font-semibold text-gray-900">
                  AI Interview
                </span>
              </div>
            </div>

            <div className="flex grow p-5 sm:p-6">
              <div className="grid w-full gap-8 lg:grid-cols-[240px_1fr]">
                {/* -------------------------------------------------
                    AI Interviewer
                    ------------------------------------------------- */}

                <AIInterviewer
                  isLoading={audio.isAudioLoading}
                  isSpeaking={audio.isAISpeaking}
                  canAnswer={audio.canAnswer}
                />

                {/* -------------------------------------------------
                    Question
                    ------------------------------------------------- */}

                <QuestionCard
                  question={interview.currentQuestion}
                  isAISpeaking={audio.isAISpeaking}
                  isAudioLoading={audio.isAudioLoading}
                  canAnswer={audio.canAnswer}
                  isRecording={recorder.recordingStatus === "recording"}
                  recordingTime={recorder.recordingTime}
                  isSubmittingAnswer={recorder.isSubmittingAnswer}
                  onAnswer={actions.handleAnswer}
                  transcript={stt.transcript}
                  partialTranscript={stt.partialTranscript}
                />
              </div>
            </div>
          </section>

          {/* =====================================================
              RIGHT
              ===================================================== */}

          <aside className="space-y-5">
            {/* ----------------------------------------------------
                Camera
                ---------------------------------------------------- */}

            <CandidateCamera
              videoRef={interview.cameraVideoRef}
              isRecording={recorder.recordingStatus === "recording"}
              micActive
            />

            {/* ----------------------------------------------------
                Interview Timer
                ---------------------------------------------------- */}

            <InterviewTimer elapsed={formatTime(interview.elapsedSeconds)} />

            {/* ----------------------------------------------------
                Note
                ---------------------------------------------------- */}

            <div className="rounded-xl border bg-gray-50 p-4">
              <p className="text-xs leading-5 text-gray-500">
                Keep your camera and microphone enabled during the interview.
                Questions may adapt based on your responses.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default Record;
