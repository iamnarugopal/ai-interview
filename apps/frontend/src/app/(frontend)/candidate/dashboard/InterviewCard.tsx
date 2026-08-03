"use client";

import { Card, CardContent } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FaBriefcase,
  FaCalendarCheck,
  FaClock,
  FaLocationDot,
  FaLaptop,
  FaCirclePlay,
  FaRotateRight,
} from "react-icons/fa6";
import Link from "next/link";
import { CandidateDashboardJobDataResponse } from "@/types/candidate";

export function InterviewCard({
  data,
}: {
  data: CandidateDashboardJobDataResponse;
}) {
  const job = data?.job;

  const isOngoing = Boolean(data?.resumeSession);

  return (
    <Card
      className={`w-full p-0 transition-shadow hover:shadow-md ${
        isOngoing ? "border-primary/40 bg-primary/[0.03]" : ""
      }`}
    >
      <CardContent className="p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Left */}
          <div className="flex-1">
            <div className="mb-4 flex items-center gap-3">
              <h2 className="text-xl font-semibold">{job?.title}</h2>

              {isOngoing ? (
                <Badge className="gap-1.5 bg-primary/10 text-primary hover:bg-primary/10">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-primary" />
                  </span>
                  Interview in Progress
                </Badge>
              ) : (
                <Badge variant="secondary">Available</Badge>
              )}
            </div>

            {/* Job Details */}
            <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <FaBriefcase className="size-4 text-primary" />
                <span className="capitalize">
                  {job.employment_type.replace("_", " ")}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <FaLaptop className="size-4 text-primary" />
                <span className="capitalize">
                  {job.work_mode.replace("_", " ")}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <FaBriefcase className="size-4 text-primary" />
                <span>
                  {job.experience_min} - {job.experience_max} Years
                </span>
              </div>

              <div className="flex items-center gap-2">
                <FaLocationDot className="size-4 text-primary" />
                <span>{job.location || "Location not specified"}</span>
              </div>
            </div>

            {/* Dates */}
            <div className="mt-5 flex flex-wrap gap-8">
              {isOngoing ? (
                <div className="flex items-start gap-3">
                  <FaClock className="mt-1 text-primary" />

                  <div>
                    <p className="text-xs text-muted-foreground">Started At</p>
                    <p className="font-medium">
                      {new Date(data.resumeSession!.startedAt).toLocaleString(
                        "en-GB",
                        {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true,
                        },
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <FaCalendarCheck className="mt-1 text-primary" />

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Invitation Date
                      </p>
                      <p className="font-medium">
                        {new Date(data?.invite?.created_at).toLocaleDateString(
                          "en-GB",
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <FaClock className="mt-1 text-destructive" />

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Expires On
                      </p>
                      <p className="font-medium">
                        {new Date(data?.invite?.expiry_date).toLocaleDateString(
                          "en-GB",
                        )}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right */}
          <div className="flex items-center">
            <Button
              size="lg"
              className="gap-2"
              variant={isOngoing ? "default" : "default"}
              asChild
            >
              <Link href={`/candidate/interview/${data?.invite?.uniqueId}`}>
                {isOngoing ? (
                  <>
                    <FaRotateRight />
                    Resume Interview
                  </>
                ) : (
                  <>
                    <FaCirclePlay />
                    Start Interview
                  </>
                )}
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
