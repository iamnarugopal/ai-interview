"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { FaSpinner } from "react-icons/fa";
import { FaVideo, FaDisplay } from "react-icons/fa6";
import {
  LucideMoveLeft,
  LucideUserRoundCheck,
  LucideUserRoundX,
} from "lucide-react";
import { toast } from "react-toastify";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VideoPlayer } from "@/components/elements/VideoPlayer";
import Tooltip from "@/components/ui/tooltip";
import ReviewFormCard from "@/components/templates/frontend/job/interview/ReviewFormCard";
import {
  useGetAttemptDetailQuery,
  useUpdateInitationStatusMutation,
} from "@/services/invitation";
import type {
  InterviewMediaItem,
  InterviewRecommendation,
  InterviewResultDetail,
} from "@/types/invitation";

interface InterviewDetailProps {
  params: Promise<{ job_id: string; interview_id: string }>;
}

type StatusAction = "ready_for_review" | "shortlisted" | "rejected";

const STATUS_LABELS: Record<number, string> = {
  1: "Invited",
  2: "Interview Started",
  3: "Ready for Review",
  4: "Shortlisted",
  5: "Rejected",
  6: "Expired",
  7: "Cancelled",
};

const RECOMMENDATION_LABELS: Record<InterviewRecommendation, string> = {
  strong_hire: "Strong Hire",
  hire: "Hire",
  consider: "Consider",
  no_hire: "No Hire",
};

function formatScore(value?: number | null) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  return Number(value).toFixed(1);
}

function MediaPanel({
  title,
  icon,
  media,
}: {
  title: string;
  icon: React.ReactNode;
  media: InterviewMediaItem | null;
}) {
  const src = media?.stream_url || media?.video_url || "";
  const status = media?.merge_status;

  return (
    <div className="overflow-hidden rounded-xl border border-white/8 bg-[#111a22]">
      <div className="flex items-center gap-2 border-b border-white/8 px-4 py-3">
        <span className="text-slate-400">{icon}</span>
        <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
        {status && (
          <Badge
            variant="outline"
            className="ml-auto border-white/10 capitalize text-slate-400"
          >
            {status}
          </Badge>
        )}
      </div>

      <div className="aspect-video overflow-hidden bg-white/5">
        {src && status === "ready" ? (
          <VideoPlayer
            src={src}
            poster={media?.thumbnail_url || undefined}
          />
        ) : (
          <div className="flex h-full min-h-50 flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="text-sm font-medium text-slate-300">
              {!media
                ? "No recording available"
                : status === "failed"
                  ? "Recording failed to process"
                  : status === "processing" || status === "pending"
                    ? "Recording is being processed…"
                    : "Recording unavailable"}
            </p>
            {media?.error_message ? (
              <p className="text-xs text-rose-300/80">{media.error_message}</p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

function ScoreCard({ result }: { result: InterviewResultDetail | null }) {
  if (!result) {
    return (
      <div className="rounded-xl border border-white/8 bg-[#111a22] p-4">
        <h6 className="mb-2 font-semibold text-slate-100">AI Score</h6>
        <p className="text-sm text-slate-500">
          Scores will appear after the interview is fully evaluated.
        </p>
      </div>
    );
  }

  const scores = [
    { label: "Overall", value: result.overall_score },
    { label: "Technical", value: result.technical_score },
    { label: "Communication", value: result.communication_score },
    { label: "Relevance", value: result.relevance_score },
  ];

  return (
    <div className="rounded-xl border border-white/8 bg-[#111a22] p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h6 className="font-semibold text-slate-100">AI Score</h6>
        {result.recommendation ? (
          <Badge className="border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
            {RECOMMENDATION_LABELS[result.recommendation]}
          </Badge>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {scores.map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-white/8 bg-white/3 px-3 py-2.5"
          >
            <p className="text-xs tracking-wide text-slate-500 uppercase">
              {item.label}
            </p>
            <p className="mt-1 text-xl font-semibold text-slate-50">
              {formatScore(item.value)}
            </p>
          </div>
        ))}
      </div>

      {result.summary ? (
        <div className="mt-4">
          <p className="mb-1 text-xs font-medium tracking-wide text-slate-500 uppercase">
            Summary
          </p>
          <p className="text-sm leading-6 text-slate-300">{result.summary}</p>
        </div>
      ) : null}

      {result.strengths ? (
        <div className="mt-4">
          <p className="mb-1 text-xs font-medium tracking-wide text-slate-500 uppercase">
            Strengths
          </p>
          <p className="text-sm leading-6 text-slate-300">{result.strengths}</p>
        </div>
      ) : null}

      {result.weaknesses ? (
        <div className="mt-4">
          <p className="mb-1 text-xs font-medium tracking-wide text-slate-500 uppercase">
            Weaknesses
          </p>
          <p className="text-sm leading-6 text-slate-300">{result.weaknesses}</p>
        </div>
      ) : null}
    </div>
  );
}

const InterviewDetail: React.FC<InterviewDetailProps> = ({ params }) => {
  const resolvedParams = React.use(params);
  const jobUniqueId = resolvedParams.job_id;
  const inviteUniqueId = resolvedParams.interview_id;

  const { data, isLoading, isError, error, refetch } = useGetAttemptDetailQuery(
    {
      job_unique_id: jobUniqueId,
      invite_unique_id: inviteUniqueId,
    },
  );

  const [updateInvitationStatus, { isLoading: isUpdatingStatus }] =
    useUpdateInitationStatusMutation();

  const [isStatusModalOpen, setIsStatusModalOpen] = useState<StatusAction | "">(
    "",
  );
  const [activeMediaTab, setActiveMediaTab] = useState("camera");

  const inviteDetail = data?.data?.inviteDetail;
  const reviewDetail = data?.data?.reviewDetail ?? null;
  const qa = data?.data?.qa ?? [];
  const media = data?.data?.media;
  const result = data?.data?.result ?? null;
  const status = Number(inviteDetail?.status ?? 0);

  const answeredCount = useMemo(
    () => qa.filter((item) => !!item.answer_transcript?.trim()).length,
    [qa],
  );

  const statusModalOpen = (type: StatusAction) => {
    setIsStatusModalOpen(type);
  };

  const statusModalClose = () => {
    setIsStatusModalOpen("");
  };

  const changeStatus = async () => {
    if (!inviteDetail?.id || !isStatusModalOpen) return;

    const nextStatus =
      isStatusModalOpen === "ready_for_review"
        ? 3
        : isStatusModalOpen === "shortlisted"
          ? 4
          : isStatusModalOpen === "rejected"
            ? 5
            : 0;

    if (!nextStatus) {
      toast.error("Invalid status");
      return;
    }

    try {
      const res = await updateInvitationStatus({
        id: inviteDetail.id,
        data: { status: nextStatus },
      }).unwrap();

      if (res.success) {
        statusModalClose();
        toast.success(res.message || "Status updated");
        void refetch();
      } else {
        throw new Error(res.message);
      }
    } catch (err: unknown) {
      const apiError = err as { data?: { message?: string }; message?: string };
      toast.error(
        apiError?.data?.message || apiError?.message || "Something went wrong!",
      );
    }
  };

  if (isLoading) {
    return (
      <div className="grid min-h-80 place-items-center">
        <FaSpinner className="size-8 animate-spin text-slate-300" />
      </div>
    );
  }

  if (isError || !inviteDetail) {
    const message =
      (error as { data?: { message?: string } })?.data?.message ||
      "Interview details not found";

    return (
      <section className="flex min-h-full flex-1 flex-col py-5 lg:py-6">
        <div className="container">
          <Button asChild className="mb-3" variant="link">
            <Link href={`/company/jobs/${jobUniqueId}/invites`}>
              <LucideMoveLeft className="mr-2" />
              Back to candidates
            </Link>
          </Button>
          <div className="rounded-xl border border-white/8 bg-[#111a22] p-8 text-center">
            <p className="text-slate-300">{message}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="flex min-h-full flex-1 flex-col py-5 lg:py-6">
        <div className="container">
          <Button asChild className="mb-3" variant="link">
            <Link
              href={`/company/jobs/${jobUniqueId}/invites?status=ready_for_review`}
            >
              <LucideMoveLeft className="mr-2" />
              Back to All Candidates
            </Link>
          </Button>

          <div className="flex flex-col gap-5 lg:flex-row">
            <div className="order-1 w-full shrink-0 lg:w-[35%] xl:w-87.5">
              <div className="flex flex-col gap-5">
                <div
                  className={`rounded-xl border border-white/8 p-4 ${
                    status === 4
                      ? "bg-emerald-500/5"
                      : status === 5
                        ? "bg-destructive/10"
                        : "bg-[#111a22]"
                  }`}
                >
                  <div className="flex">
                    <div className="grow">
                      <div className="font-bold text-slate-50">
                        {inviteDetail.first_name} {inviteDetail.last_name}
                      </div>
                      <div className="break-all text-slate-400">
                        {inviteDetail.email}
                      </div>
                      <div className="mt-2">
                        <Badge
                          variant="outline"
                          className="border-white/10 text-slate-300"
                        >
                          {STATUS_LABELS[status] || "Unknown"}
                        </Badge>
                      </div>
                      <p className="mt-3 text-xs text-slate-500">
                        {answeredCount} answered · {qa.length} questions
                      </p>
                    </div>
                    <div className="shrink-0">
                      {status === 4 && (
                        <Tooltip title="Candidate is shortlisted">
                          <LucideUserRoundCheck className="size-10 text-emerald-400" />
                        </Tooltip>
                      )}
                      {status === 5 && (
                        <Tooltip title="Candidate is rejected">
                          <LucideUserRoundX className="size-10 text-destructive/50" />
                        </Tooltip>
                      )}
                    </div>
                  </div>

                  {status === 5 ? (
                    <div className="mt-3">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => statusModalOpen("ready_for_review")}
                        className="w-full"
                      >
                        Move Back To Review
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {status === 4 && (
                        <Button
                          type="button"
                          onClick={() => statusModalOpen("ready_for_review")}
                        >
                          To Review
                        </Button>
                      )}
                      {status === 3 && (
                        <Button
                          type="button"
                          onClick={() => statusModalOpen("shortlisted")}
                        >
                          Shortlist
                        </Button>
                      )}
                      {(status === 3 || status === 4) && (
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => statusModalOpen("rejected")}
                        >
                          Reject
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <ScoreCard result={result} />

                <ReviewFormCard
                  invite_id={String(inviteDetail.id)}
                  reviewData={reviewDetail}
                />
              </div>
            </div>

            <div className="order-0 grow lg:order-2">
              <div className="flex flex-col gap-5">
                <div className="hidden gap-5 lg:grid lg:grid-cols-2">
                  <MediaPanel
                    title="Camera stream"
                    icon={<FaVideo className="size-3.5" />}
                    media={media?.camera ?? null}
                  />
                  <MediaPanel
                    title="Display stream"
                    icon={<FaDisplay className="size-3.5" />}
                    media={media?.screen ?? null}
                  />
                </div>

                <div className="lg:hidden">
                  <Tabs
                    value={activeMediaTab}
                    onValueChange={setActiveMediaTab}
                  >
                    <TabsList className="mb-3 grid w-full grid-cols-2">
                      <TabsTrigger value="camera">Camera</TabsTrigger>
                      <TabsTrigger value="screen">Display</TabsTrigger>
                    </TabsList>
                    <TabsContent value="camera">
                      <MediaPanel
                        title="Camera stream"
                        icon={<FaVideo className="size-3.5" />}
                        media={media?.camera ?? null}
                      />
                    </TabsContent>
                    <TabsContent value="screen">
                      <MediaPanel
                        title="Display stream"
                        icon={<FaDisplay className="size-3.5" />}
                        media={media?.screen ?? null}
                      />
                    </TabsContent>
                  </Tabs>
                </div>

                <div className="rounded-xl border border-white/8 bg-[#111a22] p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="text-base font-semibold text-slate-100">
                      Questions & answers
                    </h3>
                    <span className="text-xs text-slate-500">
                      {answeredCount}/{qa.length}
                    </span>
                  </div>

                  {qa.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No interview questions found for this candidate yet.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {qa.map((item) => (
                        <div
                          key={item.question_unique_id}
                          className="rounded-lg border border-white/8 bg-white/3 p-4"
                        >
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <Badge
                              variant="outline"
                              className="border-white/10 text-slate-400"
                            >
                              Q{item.sequence_no}
                            </Badge>
                            {item.difficulty ? (
                              <Badge
                                variant="outline"
                                className="border-white/10 capitalize text-slate-400"
                              >
                                {item.difficulty}
                              </Badge>
                            ) : null}
                            {item.answer_score != null ? (
                              <Badge className="bg-white/10 text-slate-200">
                                Score {formatScore(item.answer_score)}
                              </Badge>
                            ) : null}
                            {item.answer_quality ? (
                              <Badge
                                variant="outline"
                                className="border-white/10 capitalize text-slate-400"
                              >
                                {item.answer_quality}
                              </Badge>
                            ) : null}
                          </div>

                          <p className="text-sm font-medium text-slate-100">
                            {item.question_text}
                          </p>

                          <div className="mt-3 rounded-md border border-white/6 bg-[#0b1218]/80 p-3">
                            <p className="mb-1 text-xs tracking-wide text-slate-500 uppercase">
                              Candidate answer
                            </p>
                            <p className="text-sm leading-6 whitespace-pre-wrap text-slate-300">
                              {item.answer_transcript?.trim() ||
                                "No answer submitted"}
                            </p>
                          </div>

                          {item.ai_feedback ? (
                            <div className="mt-3">
                              <p className="mb-1 text-xs tracking-wide text-slate-500 uppercase">
                                AI feedback
                              </p>
                              <p className="text-sm leading-6 text-slate-400">
                                {item.ai_feedback}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Dialog
        open={!!isStatusModalOpen}
        onOpenChange={(open) => {
          if (!open) statusModalClose();
        }}
      >
        <DialogContent
          className="sm:max-w-125"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {isStatusModalOpen === "ready_for_review"
                ? "Move to Review"
                : isStatusModalOpen === "shortlisted"
                  ? "Shortlist"
                  : isStatusModalOpen === "rejected"
                    ? "Reject"
                    : ""}{" "}
              Candidate
            </DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to{" "}
              {isStatusModalOpen === "ready_for_review"
                ? "move this candidate back to review"
                : isStatusModalOpen === "shortlisted"
                  ? "shortlist this candidate"
                  : isStatusModalOpen === "rejected"
                    ? "reject this candidate"
                    : "update this candidate"}
              ?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="mb-4 rounded-lg border border-white/8 bg-white/3 p-3">
              <h6 className="mb-0 text-base font-semibold md:mb-2">
                {inviteDetail.first_name} {inviteDetail.last_name}
              </h6>
              <div>{inviteDetail.email}</div>
            </div>
            <div className="flex gap-3">
              <Button
                type="button"
                onClick={() => {
                  void changeStatus();
                }}
                disabled={isUpdatingStatus}
                variant={
                  isStatusModalOpen === "rejected" ? "destructive" : "default"
                }
              >
                {isUpdatingStatus
                  ? "Updating..."
                  : isStatusModalOpen === "ready_for_review"
                    ? "Move to Review"
                    : isStatusModalOpen === "shortlisted"
                      ? "Shortlist"
                      : isStatusModalOpen === "rejected"
                        ? "Reject"
                        : "Update"}
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={statusModalClose}
                disabled={isUpdatingStatus}
              >
                Close
              </Button>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default InterviewDetail;
