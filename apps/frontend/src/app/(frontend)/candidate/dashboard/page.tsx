"use client";

import { useCandidateGetDashboardDataQuery } from "@/services/candidate";
import { InterviewCard } from "./InterviewCard";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";

const Dashboard = () => {
  const { data: dashboardData, isLoading } =
    useCandidateGetDashboardDataQuery();

  const activeJobs =
    dashboardData?.data?.jobs?.filter(
      (job) => new Date(job.invite.expiry_date) > new Date(),
    ) ?? [];

  return (
    <section className="py-6 lg:py-10 bg-linear-to-b from-slate-50 to-slate-100 min-h-[80vh]">
      <div className="container">
        <div className="mb-8 lg:mb-10">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary mb-2">
            Candidate Dashboard
          </p>
          <h1 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-3">
            Welcome back 👋
          </h1>
          <p className="text-slate-600 max-w-2xl text-base lg:text-lg">
            Complete your interviews, track your applications, and showcase your
            skills—all from one place.
          </p>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[...Array(3)].map((_, index) => (
              <Skeleton key={index} className="h-40 w-full rounded-xl" />
            ))}
          </div>
        ) : activeJobs.length > 0 ? (
          <div className="grid gap-6">
            {activeJobs.map((job) => (
              <InterviewCard key={job.invite.uniqueId} data={job} />
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center">
            <div className="flex max-w-md flex-col items-center text-center">
              <Image
                src="/images/not-found.svg"
                alt="No job invitations found"
                width={200}
                height={200}
                priority
              />

              <h2 className="mt-6 text-2xl font-semibold text-foreground">
                No Job Invitations Found
              </h2>

              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                You don't have any active job invitations at the moment.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Dashboard;
