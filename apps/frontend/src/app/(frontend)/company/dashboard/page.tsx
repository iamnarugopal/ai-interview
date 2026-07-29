"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { BsBriefcase, BsCameraVideo } from "react-icons/bs";
import { MdOutlineColorLens } from "react-icons/md";
import { ArrowRight } from "lucide-react";
import { useGetDashboardDataQuery } from "@/services/company";

const Dashboard = () => {
  const { data: dashboardData } = useGetDashboardDataQuery();

  const cards = [
    {
      title: "Jobs",
      count: dashboardData?.data?.jobs_count || 0,
      subtitle: "Manage openings, candidates, and hiring workflows.",
      button: "Manage Jobs",
      icon: BsBriefcase,
      href: "/company/jobs",
      gradient: "from-blue-500 via-indigo-500 to-purple-500",
      lightBg: "from-blue-50 to-indigo-50",
      iconBg: "bg-blue-500/10",
    },
    {
      title: "Video Library",
      count: dashboardData?.data?.videos_count || 0,
      subtitle: "Organize intro videos, question banks, and media assets.",
      button: "View Library",
      icon: BsCameraVideo,
      href: "/company/video-gallery",
      gradient: "from-fuchsia-500 via-pink-500 to-rose-500",
      lightBg: "from-fuchsia-50 to-pink-50",
      iconBg: "bg-pink-500/10",
    },
    {
      title: "Manage Themes",
      count: dashboardData?.data?.themes_count || 0,
      subtitle: "Customize brand identity, colors, and candidate experience.",
      button: "Manage Themes",
      icon: MdOutlineColorLens,
      href: "/company/account/manage-theme",
      gradient: "from-emerald-500 via-teal-500 to-cyan-500",
      lightBg: "from-emerald-50 to-teal-50",
      iconBg: "bg-emerald-500/10",
    },
  ];

  return (
    <section className="py-6 lg:py-10 bg-linear-to-b from-slate-50 to-slate-100 min-h-[80vh]">
      <div className="container">
        <div className="mb-8 lg:mb-10">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary mb-2">
            Company Dashboard
          </p>
          <h1 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-3">
            Welcome back 👋
          </h1>
          <p className="text-slate-600 max-w-2xl text-base lg:text-lg">
            Manage your hiring ecosystem, streamline interviews, and optimize
            candidate experience from one place.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 xl:gap-8">
          {cards.map((card, index) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className={`group relative overflow-hidden rounded-3xl border border-white/60 bg-white/90 backdrop-blur-sm shadow-md hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 ${
                  index === 2 ? "md:col-span-2 xl:col-span-1" : ""
                }`}
              >
                <div
                  className={`absolute inset-0 bg-linear-to-br ${card.lightBg} opacity-60`}
                />

                <div
                  className={`absolute -top-16 -right-16 w-48 h-48 rounded-full bg-linear-to-br ${card.gradient} opacity-15 blur-3xl group-hover:scale-110 transition-transform duration-500`}
                />

                <div className="relative p-6 lg:p-7">
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <p className="text-sm font-semibold text-slate-500 mb-2 uppercase tracking-wide">
                        Dashboard
                      </p>
                      <h3 className="text-2xl lg:text-3xl font-bold text-slate-900 mb-2">
                        {card.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed max-w-xs">
                        {card.subtitle}
                      </p>
                    </div>

                    <div
                      className={`w-16 h-16 rounded-2xl ${card.iconBg} flex items-center justify-center border border-white/50 shadow-sm`}
                    >
                      <Icon className="size-8 text-slate-800" />
                    </div>
                  </div>

                  <div className="mb-8 flex items-end justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500 mb-2">
                        Total Count
                      </p>
                      <h4 className="text-5xl font-extrabold tracking-tight text-slate-900">
                        {card.count}
                      </h4>
                    </div>
                  </div>

                  <Button
                    asChild
                    size="lg"
                    className={`w-full h-14 rounded-2xl bg-linear-to-r ${card.gradient} text-white text-base font-semibold shadow-lg group-hover:shadow-xl transition-all duration-300`}
                  >
                    <Link
                      href={card.href}
                      className="flex items-center justify-center gap-2"
                    >
                      {card.button}
                      <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Dashboard;
