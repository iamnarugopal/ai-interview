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
      <div className="grid min-h-svh place-items-center bg-[#0b1218]">
        <FaSpinner className="size-8 animate-spin text-slate-300" />
      </div>
    );
  }

  /**
   * ------------------------------------------------------------
   * Start Screen
   * ------------------------------------------------------------
   */

  /**
   * ------------------------------------------------------------
   * Interview
   * ------------------------------------------------------------
   */

  return (
    <>
      <HiddenAudio
        audioRef={audio.audioRef}
        onLoadStart={audio.handleLoadStart}
        onCanPlay={audio.handleCanPlay}
        onPlay={audio.handlePlay}
        onEnded={audio.handleEnded}
        onError={audio.handleError}
      />
      {!interview.interviewStarted ? (
        <StartInterview
          jobTitle={jobTitle}
          companyName={companyName}
          themeColor={themeColor}
          loading={interview.isStarting}
          error={interview.startStatus === "error"}
          onStart={actions.startInterview}
        />
      ) : (
        <div className="min-h-svh bg-[#0b1218] text-[#e8eef2]">
          <InterviewHeader
            jobTitle={jobTitle}
            companyName={companyName}
            onEndInterview={interview.stopInterview}
          />
          <main className="container py-6 lg:py-8">
            <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
              <section className="flex min-h-162.5 flex-col rounded-xl border border-white/8 bg-[#111a22]">
                <div className="border-b border-white/8 px-6 py-4 sm:px-8">
                  <div className="flex items-center gap-2">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-slate-300 opacity-50" />
                      <span className="relative inline-flex size-2 rounded-full bg-slate-300" />
                    </span>
                    <span className="text-sm font-semibold text-slate-100">
                      AI Interview
                    </span>
                  </div>
                </div>

                <div className="flex grow p-5 sm:p-6">
                  <div className="grid w-full gap-8 lg:grid-cols-[240px_1fr]">
                    <AIInterviewer
                      isLoading={audio.isAudioLoading}
                      isSpeaking={audio.isAISpeaking}
                      canAnswer={audio.canAnswer}
                      isOutro={interview.currentQuestion?.type === "outro"}
                    />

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
              <aside className="space-y-5">
                <CandidateCamera
                  videoRef={interview.cameraVideoRef}
                  isRecording={recorder.recordingStatus === "recording"}
                  micActive
                />

                <InterviewTimer
                  elapsed={formatTime(interview.elapsedSeconds)}
                />

                <div className="rounded-xl border border-white/8 bg-[#111a22] p-4">
                  <p className="text-xs leading-5 text-slate-500">
                    Keep your camera and microphone enabled during the
                    interview. Questions may adapt based on your responses.
                  </p>
                </div>
              </aside>
            </div>
          </main>
        </div>
      )}
    </>
  );
};

export default Record;
