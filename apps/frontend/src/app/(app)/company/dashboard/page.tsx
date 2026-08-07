"use client";
import Link from "next/link";
import { BsBriefcase, BsPeople } from "react-icons/bs";
import { MdOutlineColorLens } from "react-icons/md";
import { ArrowUpRight } from "lucide-react";
import { useGetDashboardDataQuery } from "@/services/company";
import { useSession } from "next-auth/react";

const Dashboard = () => {
  const { data: dashboardData } = useGetDashboardDataQuery();
  const { data: session } = useSession();
  const firstName = session?.user?.first_name;

  const cards = [
    {
      title: "Jobs",
      count: dashboardData?.data?.jobs_count || 0,
      subtitle: "Openings, candidates, and hiring workflows.",
      button: "Manage jobs",
      icon: BsBriefcase,
      href: "/company/jobs",
      index: "01",
    },
    {
      title: "Candidates",
      count: dashboardData?.data?.candidates_count || 0,
      subtitle: "Invites, reviews, and hiring decisions.",
      button: "View candidates",
      icon: BsPeople,
      href: "/company/candidates",
      index: "02",
    },
    {
      title: "Themes",
      count: dashboardData?.data?.themes_count || 0,
      subtitle: "Brand identity and candidate experience.",
      button: "Manage themes",
      icon: MdOutlineColorLens,
      href: "/company/settings/theme",
      index: "03",
    },
  ];

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden bg-[#0b1218] text-[#e8eef2]">
      {/* Atmosphere */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,110,140,0.18),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(30,60,80,0.22),transparent_45%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35] bg-[linear-gradient(rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.06)_1px,transparent_1px)] bg-size-[64px_64px] mask-[radial-gradient(ellipse_at_center,black_35%,transparent_75%)]"
      />

      <div className="relative container py-10 lg:py-14">
        <header className="mb-12 max-w-2xl lg:mb-16">
          <p className="mb-4 text-[11px] font-medium tracking-[0.28em] text-slate-400 uppercase">
            Command center
          </p>
          <h1 className="mb-4 text-[clamp(1.85rem,4vw,2.75rem)] leading-[1.1] font-semibold tracking-tight text-slate-50">
            {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-400 md:text-base">
            Monitor hiring activity and move between jobs, candidates, and
            branding from one surface.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <Link
                key={card.title}
                href={card.href}
                className="group relative flex flex-col overflow-hidden rounded-xl border border-white/8 bg-[#111a22]/80 p-6 backdrop-blur-xs transition-[border-color,background-color,transform] duration-300 hover:-translate-y-0.5 hover:border-white/15 hover:bg-[#15202a] lg:p-7"
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-slate-400/40 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-[radial-gradient(circle,rgba(100,140,160,0.14),transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />

                <div className="relative mb-10 flex items-start justify-between">
                  <div className="flex size-11 items-center justify-center rounded-lg border border-white/10 bg-white/3 text-slate-300 transition-colors duration-300 group-hover:border-white/15 group-hover:text-slate-100">
                    <Icon className="size-5" />
                  </div>
                  <span className="font-mono text-[11px] tracking-[0.2em] text-slate-500">
                    {card.index}
                  </span>
                </div>

                <div className="relative mb-8">
                  <p className="mb-1 text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
                    {card.title}
                  </p>
                  <p className="mb-3 font-mono text-5xl font-light tracking-tight text-slate-50 tabular-nums">
                    {String(card.count).padStart(2, "0")}
                  </p>
                  <p className="max-w-[18rem] text-sm leading-relaxed text-slate-400">
                    {card.subtitle}
                  </p>
                </div>

                <div className="relative mt-auto flex items-center justify-between border-t border-white/6 pt-5">
                  <span className="text-sm font-medium text-slate-300 transition-colors duration-300 group-hover:text-slate-100">
                    {card.button}
                  </span>
                  <span className="flex size-8 items-center justify-center rounded-full border border-white/10 text-slate-400 transition-[color,border-color,transform] duration-300 group-hover:translate-x-0.5 group-hover:border-white/20 group-hover:text-slate-100">
                    <ArrowUpRight className="size-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Dashboard;
