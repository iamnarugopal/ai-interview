"use client";

import { useCandidateGetDashboardDataQuery } from "@/services/candidate";
import { InterviewCard } from "./InterviewCard";
import { Skeleton } from "@/components/ui/skeleton";
import NotFound from "@/components/ui/not-found";
import { useSession } from "next-auth/react";

const Dashboard = () => {
  const { data: dashboardData, isLoading } =
    useCandidateGetDashboardDataQuery();
  const { data: session } = useSession();
  const firstName = session?.user?.first_name;

  const activeJobs =
    dashboardData?.data?.jobs?.filter(
      (job) => new Date(job.invite.expiry_date) > new Date(),
    ) ?? [];

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden bg-[#0b1218] text-[#e8eef2]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,110,140,0.18),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(30,60,80,0.22),transparent_45%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35] bg-[linear-gradient(rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.06)_1px,transparent_1px)] bg-size-[64px_64px] mask-[radial-gradient(ellipse_at_center,black_35%,transparent_75%)]"
      />

      <div className="relative container py-10 lg:py-14">
        <header className="mb-12 max-w-2xl lg:mb-14">
          <p className="mb-4 text-[11px] font-medium tracking-[0.28em] text-slate-400 uppercase">
            Candidate hub
          </p>
          <h1 className="mb-4 text-[clamp(1.85rem,4vw,2.75rem)] leading-[1.1] font-semibold tracking-tight text-slate-50">
            {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-400 md:text-base">
            Review invitations, continue in-progress interviews, and complete
            assessments from one place.
          </p>
        </header>

        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[...Array(3)].map((_, index) => (
              <Skeleton
                key={index}
                className="h-40 w-full rounded-xl border border-white/8 bg-white/5"
              />
            ))}
          </div>
        ) : activeJobs.length > 0 ? (
          <div className="flex flex-col gap-4">
            {activeJobs.map((job) => (
              <InterviewCard key={job.invite.unique_id} data={job} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-white/8 bg-[#111a22]/80 py-6">
            <NotFound title="No job invitations found" />
          </div>
        )}
      </div>
    </section>
  );
};

export default Dashboard;
