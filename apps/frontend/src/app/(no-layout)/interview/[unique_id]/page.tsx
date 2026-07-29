"use client";
import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import InvitationShimmer from "@/components/elements/InvitationShimmer";
import { FaPause, FaPlay } from "react-icons/fa";
import Hls from "hls.js";
import { useRouter } from "next/navigation";
import { useGetCandidateInviteJobDetailQuery } from "@/services/candidate";
import { toast } from "react-toastify";
import { VideoStatus } from "@/types/candidate";

interface InterviewsProps {
  params: Promise<{ unique_id: string }>;
}

const Interviews: React.FC<InterviewsProps> = ({ params }) => {
  const resolvedParams = React.use(params);
  const unique_id = resolvedParams?.unique_id;
  const router = useRouter();

  const {
    data: jobDetail,
    isLoading: isJobDetailLoading,
    isError,
    error,
  } = useGetCandidateInviteJobDetailQuery(Number(unique_id));

  const videoPlayRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [videoStatus, setVideoStatus] = useState<VideoStatus>("loading");
  const [hasIntroCompletedOnce, setHasIntroCompletedOnce] = useState(false);

  const themeColor = jobDetail?.data?.jobDetail?.theme?.theme_color;

  // ─── Guard: expiry + already-attempted redirect ────────────────────────────
  useEffect(() => {
    if (!jobDetail || !jobDetail?.data?.invitationDetail) return;

    const { expiry_date, status } = jobDetail?.data?.invitationDetail;

    if (expiry_date && new Date(expiry_date) < new Date()) {
      router.push(`/interview/${unique_id}/expired`);
      return;
    }

    if (Number(status) > 1) {
      router.push(`/interview/${unique_id}/thankyou`);
    }
  }, [jobDetail, router, unique_id]);

  // ─── Guard: API error → redirect to expired ───────────────────────────────
  useEffect(() => {
    if (!isError || !error) return;
    if ("data" in error && error.data) {
      const err = error.data as { message?: string };
      if (err?.message) {
        toast.error(err.message);
      }
    }
    router.push(`/interview/${unique_id}/expired`);
  }, [isError, error, router, unique_id]);

  // ─── HLS setup with proper cleanup ────────────────────────────────────────
  useEffect(() => {
    const streamLink =
      jobDetail?.data?.jobDetail?.intro_video?.cloudinary_stream_url;
    const video = videoPlayRef.current;

    if (!streamLink || !video) return;

    // Reset loaded state for this new source
    setVideoStatus("loading");

    // Destroy any previous HLS instance before attaching a new one
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    video.pause();
    video.removeAttribute("src");
    video.load();

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Native HLS (Safari)
      video.src = streamLink;
    } else if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(streamLink);
      hls.attachMedia(video);
      hlsRef.current = hls;
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [jobDetail]);

  // ─── Actions ───────────────────────────────────────────────────────────────
  const watchIntro = async () => {
    const video = videoPlayRef.current;
    if (!video || videoStatus !== "loaded") return;
    try {
      video.currentTime = 0;
      video.muted = false;
      await video.play();
    } catch {
      video.muted = true;
      await video.play();
    }

    setVideoStatus("watching");
  };

  const handleVideoEnd = () => {
    setVideoStatus("completed");
    setHasIntroCompletedOnce(true);
  };

  const handlePlayButton = async () => {
    const video = videoPlayRef.current;
    if (!video) return;

    if (videoStatus === "playing") {
      video.pause();
      setVideoStatus("pause");
      return;
    }

    try {
      await video.play();
      setVideoStatus("playing");
    } catch {
      toast.error("Unable to play video");
    }
  };

  return (
    <section className="bg-gray-50 py-10 lg:py-20 min-h-screen items-center flex">
      <div className="container">
        <div className="bg-white rounded-lg shadow-2xl p-5 sm:p-10">
          {isJobDetailLoading ? (
            <InvitationShimmer />
          ) : (
            <div>
              {/* Logo */}
              <div className="mb-5 md:mb-10 flex">
                <Image
                  src={
                    jobDetail?.data?.jobDetail?.theme?.logo ||
                    "/images/logo.svg"
                  }
                  width={200}
                  height={60}
                  alt="Logo"
                  priority
                  className="h-15 w-auto object-contain"
                  sizes="(max-width: 768px) 100px, 200px"
                />
              </div>

              <div className="flex flex-col gap-5 lg:grow md:flex-row">
                {/* Intro video */}
                {jobDetail?.data?.jobDetail?.intro_video
                  ?.cloudinary_stream_url && (
                  <div className="group relative w-full md:w-1/2 aspect-video rounded-2xl overflow-hidden bg-gray-100 shrink-0">
                    <video
                      ref={videoPlayRef}
                      className="w-full h-full block border-none object-cover"
                      onLoadedData={() => setVideoStatus("loaded")}
                      onEnded={handleVideoEnd}
                      playsInline
                    />

                    {/* Replay / pause overlay — only after intro finishes */}
                    {(videoStatus === "completed" ||
                      videoStatus === "pause") && (
                      <button
                        type="button"
                        className="text-white bg-black/20 text-4xl absolute inset-0 w-full h-full grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        onClick={handlePlayButton}
                      >
                        <FaPlay />
                      </button>
                    )}
                    {videoStatus === "playing" && (
                      <button
                        type="button"
                        className="text-white bg-black/20 text-4xl absolute inset-0 w-full h-full grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        onClick={handlePlayButton}
                      >
                        <FaPause />
                      </button>
                    )}
                  </div>
                )}

                {/* Right panel */}
                <div className="md:grow">
                  <h6 className="font-semibold mb-3">Video Interview</h6>
                  <h1 className="mb-3 md:mb-5">
                    {jobDetail?.data?.jobDetail?.title} –{" "}
                    {jobDetail?.data?.jobDetail?.theme?.company_name ||
                      jobDetail?.data?.jobDetail?.company?.organization_name}
                  </h1>

                  {/* Before intro starts */}
                  {(videoStatus === "loading" || videoStatus === "loaded") && (
                    <div>
                      <Button
                        type="button"
                        onClick={watchIntro}
                        className="rounded-full transition-opacity hover:opacity-90"
                        size="lg"
                        disabled={videoStatus !== "loaded"}
                        style={
                          themeColor
                            ? { backgroundColor: themeColor }
                            : undefined
                        }
                      >
                        Watch Intro
                      </Button>
                    </div>
                  )}

                  {/* While intro is playing — nothing actionable, just let it run */}

                  {/* After intro completes */}
                  {(videoStatus === "watching" ||
                    videoStatus === "playing" ||
                    videoStatus === "pause" ||
                    videoStatus === "completed") && (
                    <>
                      <div className="flex gap-3 flex-wrap items-center">
                        <Button
                          className="rounded-full transition-opacity hover:opacity-90"
                          size="lg"
                          asChild={hasIntroCompletedOnce}
                          disabled={!hasIntroCompletedOnce}
                          style={
                            themeColor
                              ? { backgroundColor: themeColor }
                              : undefined
                          }
                        >
                          {hasIntroCompletedOnce ? (
                            <Link
                              href={`/interview/${unique_id}/ask-permission`}
                            >
                              Start Interview
                            </Link>
                          ) : (
                            <span>Start Interview</span>
                          )}
                        </Button>
                        <div className="ml-5 font-medium text-gray-500">
                          {jobDetail?.data?.jobDetail?.job_questions?.length}{" "}
                          question(s)
                        </div>
                      </div>

                      <div className="mt-4 sm:mt-6 text-sm text-gray-500">
                        <span className="block">
                          By clicking start interview you agree to our
                        </span>
                        <Link
                          className="text-primary font-semibold inline-block mt-1"
                          href={`${process.env.NEXT_PUBLIC_WEBSITE_URL}/terms-and-conditions`}
                          target="_blank"
                          style={themeColor ? { color: themeColor } : undefined}
                        >
                          Terms & Conditions
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Interviews;
