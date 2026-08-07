"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FaAward,
  FaCog,
  FaDownload,
  FaPen,
  FaPlus,
  FaRegTrashAlt,
  FaSearch,
  FaStar,
  FaTags,
  FaTrash,
} from "react-icons/fa";
import { Input } from "@/components/ui/input";
import { TbCaretUpDownFilled } from "react-icons/tb";
import { Label } from "@/components/ui/label";
import {
  FaArrowLeftLong,
  FaArrowRightLong,
  FaRegPaperPlane,
} from "react-icons/fa6";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "react-toastify";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ReviewFormCard from "@/components/templates/frontend/job/interview/ReviewFormCard";
import NotFound from "@/components/ui/not-found";
import Loader from "@/components/ui/loader";
import ReactPlayer from "react-player";
import {
  useGetAttemptDetailQuery,
  useUpdateInitationStatusMutation,
} from "@/services/invitation";
import { VideoPlayer } from "@/components/elements/VideoPlayer";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LucideMoveLeft,
  LucideUserRoundCheck,
  LucideUserRoundX,
} from "lucide-react";
import Tooltip from "@/components/ui/tooltip";
import { useDispatch } from "react-redux";
import { invitationApi } from "@/services/invitation";
import { AppDispatch } from "@/store/store";

interface InterviewDetailProps {
  params: Promise<{ job_id: string; interview_id: string }>;
}

const InterviewDetail: React.FC<InterviewDetailProps> = ({ params }) => {
  const resolvedParams = React.use(params);
  const {
    data: attemptDetail,
    isLoading: isAttemptDetailLoading,
    isSuccess: isAttemptDetailSuccess,
    refetch,
  } = useGetAttemptDetailQuery({
    job_unique_id: Number(resolvedParams?.job_id),
    invite_unique_id: Number(resolvedParams?.interview_id),
  });
  const [
    updateInvitationStatus,
    { isLoading: isUpdateInvitationStatusLoading },
  ] = useUpdateInitationStatusMutation();
  const dispatch = useDispatch<AppDispatch>();

  const [activeCount, setActiveCount] = useState<string>("");
  const [isStatusModalOpen, setIsStatusModalOpen] = useState<string>("");
  const [isReviewBoxOpen, setIsReviewBoxOpen] = useState<boolean>(false);
  const [isAutoplayOn, setIsAutoplayOn] = useState<boolean>(false);

  const statusModalOpen = (type: string) => {
    setIsStatusModalOpen(type);
  };
  const statusModalClose = () => {
    setIsStatusModalOpen("");
  };

  const prevVideo = () => {
    setActiveCount((prev) => String(Number(prev) > 0 ? Number(prev) - 1 : 0));
  };

  const nextVideo = () => {
    const attemptLength = attemptDetail?.data?.attemptDetail?.length ?? 0;
    if (attemptLength) {
      setActiveCount((prev) =>
        attemptLength - 1 > Number(prev) ? String(Number(prev) + 1) : prev,
      );
    }
  };

  const changeStatus = async () => {
    try {
      if (!attemptDetail?.data?.inviteDetail?.id) {
        toast.error("Invitation id is required");
        return;
      }
      const data = {
        id: attemptDetail?.data?.inviteDetail?.id,
        data: {
          status:
            isStatusModalOpen === "evaluate"
              ? 2
              : isStatusModalOpen === "shortlisted"
                ? 3
                : isStatusModalOpen === "discarded"
                  ? 4
                  : 0,
        },
      };
      const res = await updateInvitationStatus(data).unwrap();
      if (res?.success) {
        dispatch(
          invitationApi.util.updateQueryData(
            "getAttemptDetail",
            {
              job_unique_id: Number(resolvedParams?.job_id),
              invite_unique_id: Number(resolvedParams?.interview_id),
            },
            (draft) => {
              if (draft.data && res?.data?.status !== undefined) {
                draft.data.inviteDetail.status = res.data.status;
              }
            },
          ),
        );
        statusModalClose();
        toast.success(res?.message);
      } else {
        throw new Error(res?.message);
      }
    } catch (err: any) {
      toast.error(
        err?.data?.message || err?.message || err || "Something went wrong!",
      );
    }
  };

  const onVideoEnd = () => {
    const attempts = attemptDetail?.data?.attemptDetail;

    if (isAutoplayOn && attempts?.length) {
      setActiveCount((prev) => {
        const current = Number(prev);
        return attempts.length - 1 > current
          ? String(current + 1)
          : String(current);
      });
    }
  };

  // useEffect(() => {
  //   if (
  //     isVideoLoaded &&
  //     videoRef.current &&
  //     isAutoplayOn &&
  //     activeCount > 0 &&
  //     attemptDetail &&
  //     activeCount < attemptDetail?.invite?.invite_attempts?.length - 1
  //   ) {
  //     videoRef.current.play();
  //   }
  // }, [videoRef.current, activeCount, isVideoLoaded]);

  useEffect(() => {
    if (attemptDetail) {
      console.log(attemptDetail);
      if (
        attemptDetail?.data?.attemptDetail &&
        attemptDetail?.data?.attemptDetail?.length > 0
      ) {
        setActiveCount("0");
      }
      if (
        attemptDetail?.data?.reviewDetail &&
        attemptDetail?.data?.reviewDetail !== null
      ) {
        setIsReviewBoxOpen(true);
      }
    }
  }, [attemptDetail]);

  const status = Number(attemptDetail?.data?.inviteDetail?.status);

  const statusObj: Record<number, string> = {
    1: "invited",
    2: "evaluate",
    3: "shortlisted",
    4: "discarded",
  };

  return (
    <>
      <section className="flex flex-1 flex-col py-4">
        <div className="container">
          <Button asChild className="mb-3" variant={"link"}>
            <Link
              href={`/company/jobs/${resolvedParams?.job_id}/invites?status=${statusObj[status]}`}
            >
              <LucideMoveLeft className="mr-2" />
              Back to All Candidates
            </Link>
          </Button>
          {isAttemptDetailSuccess && activeCount !== null ? (
            <>
              {Number(attemptDetail?.data?.inviteDetail?.status) === 1 ? (
                <div className="sm:my-20 md:my-32">
                  <NotFound title="Not Attempted" />
                </div>
              ) : (
                <>
                  {/* <div className="flex flex-wrap items-center mb-5 gap-x-10 gap-y-3">
                    <div className="font-medium text-slate-500">
                      Key shortcuts
                    </div>
                    <div className="flex gap-3 items-center">
                      <Badge variant={"outline"} className="uppercase">
                        Space
                      </Badge>{" "}
                      <span className="text-slate-400">Play / Pause</span>
                    </div>
                    <div className="flex gap-3 items-center">
                      <Badge variant={"outline"} className="uppercase">
                        <FaArrowLeftLong />
                      </Badge>{" "}
                      <span className="text-slate-400">Prior question</span>
                    </div>
                    <div className="flex gap-3 items-center">
                      <Badge variant={"outline"} className="uppercase">
                        <FaArrowRightLong />
                      </Badge>{" "}
                      <span className="text-slate-400">Next question</span>
                    </div>
                    <div className="flex gap-3 items-center">
                      <Badge variant={"outline"} className="uppercase">
                        P
                      </Badge>{" "}
                      <span className="text-slate-400">Shortlist</span>
                    </div>
                    <div className="flex gap-3 items-center">
                      <Badge variant={"outline"} className="uppercase">
                        D
                      </Badge>{" "}
                      <span className="text-slate-400">Discard</span>
                    </div>
                    <div className="shrink-0 xl:ms-auto">
                      <Button variant={"link"} type="button">
                        Hide
                      </Button>
                    </div>
                  </div> */}
                  <div className="flex gap-5 flex-col lg:flex-row">
                    <div className="order-0 lg:grow lg:order-2">
                      <div className="flex flex-col gap-5">
                        <div className="flex flex-wrap xl:flex-nowrap -m-2">
                          <div className="p-2 order-0 flex-1 basis-1/2 xl:shrink-0 xl:order-0 lg:basis-auto xl:basis-43.75 xl:flex-none">
                            <Button
                              type="button"
                              variant={"outline"}
                              className="w-full uppercase h-auto gap-3 px-6 py-2 md:py-4 lg:h-full rounded-lg"
                              onClick={prevVideo}
                              disabled={Number(activeCount) <= 0}
                            >
                              <div className="grow">
                                <FaArrowLeftLong />
                              </div>
                              <div className="text-start grow">
                                <div className="text-xs md:text-sm">Previous</div>
                                <div className="text-xs md:text-sm">Answer</div>
                              </div>
                            </Button>
                          </div>
                          <div className="p-2 order-1 flex-1 basis-1/2 xl:shrink-0 xl:order-2 lg:basis-auto xl:basis-43.75 xl:flex-none">
                            <Button
                              type="button"
                              variant={"outline"}
                              className="w-full uppercase h-auto gap-3 px-6 py-2 md:py-4 lg:h-full rounded-lg"
                              onClick={nextVideo}
                              disabled={
                                Number(activeCount) + 1 >=
                                (attemptDetail?.data?.attemptDetail?.length ||
                                  0)
                              }
                            >
                              <div className="text-start grow">
                                <div className="text-xs md:text-sm">Next</div>
                                <div className="text-xs md:text-sm">Answer</div>
                              </div>
                              <div className="grow">
                                <FaArrowRightLong />
                              </div>
                            </Button>
                          </div>
                          <div className="p-2 order-2 basis-full xl:grow xl:order-1 xl:basis-auto">
                            <Select
                              value={activeCount ?? ""}
                              onValueChange={setActiveCount}
                            >
                              <SelectTrigger className="h-auto bg-[#111a22] p-3 shadow-none">
                                <div className="flex flex-col w-full items-start">
                                  <Label className="uppercase text-xs mb-1">
                                    Answer {Number(activeCount) + 1} of{" "}
                                    {attemptDetail?.data?.attemptDetail
                                      ?.length ?? 0}
                                  </Label>
                                  <div className="text-base md:text-xl [&>span]:whitespace-normal text-left">
                                    <SelectValue placeholder="Select question" />
                                  </div>
                                </div>
                              </SelectTrigger>
                              <SelectContent className="w-(--radix-select-trigger-width)!">
                                <SelectGroup>
                                  {attemptDetail?.data?.attemptDetail?.map(
                                    (item, index) => (
                                      <SelectItem
                                        value={String(index)}
                                        key={index}
                                        className="whitespace-normal"
                                      >
                                        {item?.attempt?.question}
                                      </SelectItem>
                                    ),
                                  )}
                                </SelectGroup>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        {activeCount !== null && (
                          <div className="overflow-hidden rounded-xl border border-white/8 bg-[#111a22] px-4 py-2">
                            {
                              attemptDetail?.data?.attemptDetail?.[
                                Number(activeCount)
                              ]?.attempt?.question_explanation
                            }
                          </div>
                        )}
                        <div className="overflow-hidden rounded-xl border border-white/8 bg-[#111a22]">
                          <div className="relative">
                            {activeCount !== null &&
                              attemptDetail?.data?.attemptDetail?.[
                                Number(activeCount)
                              ]?.answerVideo?.cloudinary_stream_url && (
                                <div className="aspect-video overflow-hidden rounded-xl bg-white/5">
                                  <VideoPlayer
                                    src={
                                      attemptDetail?.data?.attemptDetail?.[
                                        Number(activeCount)
                                      ]?.answerVideo?.cloudinary_stream_url
                                    }
                                    autoPlay={isAutoplayOn}
                                    onEnded={onVideoEnd}
                                  />
                                </div>
                              )}
                          </div>
                          <div className="p-4">
                            <div className="flex gap-5 justify-end">
                              <div className="flex items-center gap-3">
                                <Switch
                                  id="autoplaylabel"
                                  checked={isAutoplayOn}
                                  onCheckedChange={setIsAutoplayOn}
                                />
                                <Label className="m-0" htmlFor="autoplaylabel">
                                  Autoplay:{" "}
                                  <span className="text-primary">
                                    {isAutoplayOn ? "On" : "Off"}
                                  </span>
                                </Label>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="w-full lg:w-[35%] xl:w-87.5 order-1 lg:shrink-0 lg:order-1">
                      <div className="flex flex-col gap-5">
                        <div
                          className={`rounded-lg border border-white/8 p-4 ${
                            status === 3
                              ? "bg-white/5"
                              : status === 4
                                ? "bg-destructive/10"
                                : "bg-[#111a22]"
                          }`}
                        >
                          <div className="flex">
                            <div className="grow">
                              <div className="font-bold">
                                {attemptDetail?.data?.inviteDetail?.first_name}{" "}
                                {attemptDetail?.data?.inviteDetail?.last_name}
                              </div>
                              <div className="break-all text-slate-400">
                                {attemptDetail?.data?.inviteDetail?.email}
                              </div>
                            </div>
                            <div className="shrink-0">
                              {status === 3 && (
                                <Tooltip title="Candidate is hired">
                                  <LucideUserRoundCheck className="size-10 text-primary" />
                                </Tooltip>
                              )}
                              {status === 4 && (
                                <Tooltip title="Candidate is discarded">
                                  <LucideUserRoundX className="size-10 text-destructive/50" />
                                </Tooltip>
                              )}
                            </div>
                          </div>

                          {status === 4 ? (
                            <div className="mt-3">
                              <Button
                                type="button"
                                variant={"secondary"}
                                onClick={() => statusModalOpen("evaluate")}
                                className="w-full"
                              >
                                Move Back To Evaluate
                              </Button>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-3 mt-3">
                              {status === 3 && (
                                <Button
                                  type="button"
                                  onClick={() => statusModalOpen("evaluate")}
                                >
                                  To Evaluate
                                </Button>
                              )}
                              {status === 2 && (
                                <Button
                                  type="button"
                                  onClick={() => statusModalOpen("shortlisted")}
                                >
                                  Shortlist
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant={"destructive"}
                                onClick={() => statusModalOpen("discarded")}
                              >
                                Discard
                              </Button>
                            </div>
                          )}
                          {/* 
                          <div className="grid  mt-3">
                            <Button type="button" variant={"outline"}>
                              Share candidate
                            </Button>
                          </div> */}
                        </div>
                        {isReviewBoxOpen ? (
                          <div className="rounded-xl border border-white/8 bg-[#111a22] p-4">
                            <div className="flex justify-between">
                              <div className="grow">
                                <h6 className="font-semibold mb-4">
                                  Your Review
                                </h6>
                              </div>
                              <div className="shrink-0">
                                <Button
                                  variant={"link"}
                                  onClick={() => setIsReviewBoxOpen(false)}
                                >
                                  <FaPen />
                                  Edit
                                </Button>
                              </div>
                            </div>
                            <div className="text-slate-500">
                              <div className="mb-2">
                                <Badge>
                                  <FaStar className="me-2" />
                                  {attemptDetail?.data?.reviewDetail?.rating}
                                </Badge>
                              </div>
                              <div>
                                {attemptDetail?.data?.reviewDetail?.review}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <ReviewFormCard
                              invite_id={String(
                                attemptDetail?.data?.inviteDetail?.id,
                              )}
                              reviewData={attemptDetail?.data?.reviewDetail}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="flex gap-5 flex-col lg:flex-row">
              <div className="order-0 lg:grow lg:order-2">
                <div className="flex flex-col gap-5">
                  <div className="">
                    <Skeleton className="h-24 rounded-lg" />
                  </div>
                  <div className="">
                    <div>
                      <Skeleton className="aspect-video rounded-lg" />
                    </div>
                  </div>
                  <Skeleton className="h-24 rounded-lg" />
                </div>
              </div>
              <div className="w-full lg:w-[35%] xl:w-87.5 order-1 lg:shrink-0 lg:order-1">
                <div className="flex flex-col gap-5">
                  <Skeleton className="h-44 rounded-lg" />
                  <Skeleton className="h-64 rounded-lg" />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <Dialog open={!!isStatusModalOpen} onOpenChange={statusModalClose}>
        <DialogContent
          className="sm:max-w-125"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {isStatusModalOpen === "evaluate"
                ? "To Evaluate"
                : isStatusModalOpen === "shortlisted"
                  ? "Shortlist"
                  : isStatusModalOpen === "discarded"
                    ? "Discard"
                    : ""}{" "}
              Candidate
            </DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to{" "}
              {isStatusModalOpen === "evaluate"
                ? "evaluate"
                : isStatusModalOpen === "shortlisted"
                  ? "shortlist"
                  : isStatusModalOpen === "discarded"
                    ? "discard"
                    : ""}{" "}
              this candidate?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="mb-4 rounded-lg border border-white/8 bg-white/3 p-3">
              <h6 className="font-semibold text-base mb-0 md:mb-2 md:h6">
                {attemptDetail?.data?.inviteDetail?.first_name}{" "}
                {attemptDetail?.data?.inviteDetail?.last_name}
              </h6>
              <div>{attemptDetail?.data?.inviteDetail?.email}</div>
            </div>
            <div className="flex gap-3">
              <Button
                type="button"
                disabled={isUpdateInvitationStatusLoading}
                onClick={changeStatus}
                variant={
                  isStatusModalOpen === "discarded" ? "destructive" : "default"
                }
              >
                {isStatusModalOpen === "evaluate" ? (
                  <>
                    {isUpdateInvitationStatusLoading
                      ? "Evaluating..."
                      : "Evaluate"}
                  </>
                ) : isStatusModalOpen === "shortlisted" ? (
                  <>
                    {isUpdateInvitationStatusLoading
                      ? "Shortlisting..."
                      : "Shortlist"}
                  </>
                ) : isStatusModalOpen === "discarded" ? (
                  <>
                    {isUpdateInvitationStatusLoading
                      ? "Discarding..."
                      : "Discard"}
                  </>
                ) : (
                  <>
                    {isUpdateInvitationStatusLoading ? "Updating..." : "Update"}
                  </>
                )}
              </Button>
              <Button
                variant={"outline"}
                type="button"
                onClick={statusModalClose}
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
