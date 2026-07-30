"use client";

import { useCandidateGetDashboardDataQuery } from "@/services/candidate";
import { InterviewCard } from "./InterviewCard";

const Dashboard = () => {
  const { data: dashboardData } = useCandidateGetDashboardDataQuery();

  console.log("dashboardData", dashboardData);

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

        <div className="grid gap-6">
          {dashboardData?.data?.jobs?.map((job) => (
            <InterviewCard key={job.invitation_id} job={job} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Dashboard;
