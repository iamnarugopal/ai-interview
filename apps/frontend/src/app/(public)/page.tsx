import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import "./landing.css";

const companyFeatures = [
  {
    title: "Job openings",
    body: "Create roles with rich descriptions, employment type, work mode, and structured interview settings.",
  },
  {
    title: "Branded experience",
    body: "Apply company themes and branding so every candidate sees a consistent, professional interview flow.",
  },
  {
    title: "Candidate invites",
    body: "Invite by email, look up returning candidates, and send guided interview links with clear expiry.",
  },
  {
    title: "Hiring pipeline",
    body: "Track every invite from invited to started, ready for review, shortlisted, rejected, or expired.",
  },
  {
    title: "Video review",
    body: "Watch camera and screen recordings side by side, then decide with the full interview context.",
  },
  {
    title: "AI evaluation",
    body: "Get overall, technical, communication, and relevance scores with per-question feedback and hire recommendations.",
  },
];

const candidateFeatures = [
  {
    title: "Invitation hub",
    body: "See every open interview invite in one dashboard, with role details and deadlines in plain view.",
  },
  {
    title: "Job clarity",
    body: "Review the company, role, and interview expectations before you start recording.",
  },
  {
    title: "Device check",
    body: "Confirm camera, microphone, and connection quality so the session runs smoothly from the first question.",
  },
  {
    title: "Guided recording",
    body: "Complete a structured video interview at your own pace, with clear prompts and timed answers.",
  },
  {
    title: "AI-led questions",
    body: "Answer adaptive spoken questions that follow your responses instead of a rigid one-size script.",
  },
  {
    title: "Own your schedule",
    body: "No calendar juggling. Finish when you are ready and submit with a clear completion flow.",
  },
];

const Home = () => {
  return (
    <main className="bg-muted text-foreground">
      {/* Hero — one composition */}
      <section className="relative min-h-svh overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src="/images/landing-hero.jpg"
            alt="Candidate in a focused interview session"
            fill
            priority
            className="landing-hero-media object-cover object-[center_30%]"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-linear-to-r from-[#0b1c24]/88 via-[#0b1c24]/55 to-[#0b1c24]/20" />
          <div className="absolute inset-0 bg-linear-to-t from-[#0b1c24]/70 via-transparent to-[#0b1c24]/25" />
        </div>

        <div className="relative z-10 flex min-h-svh flex-col">
          <header className="landing-fade-in flex items-center justify-between px-6 py-6 md:px-10 lg:px-14">
            <div className="">
              <Image
                src="/images/icon.svg"
                alt="Candenix"
                priority
                width={80}
                height={80}
              />
            </div>
            <nav className="flex items-center gap-6 text-sm text-white/85">
              <a href="#for-companies" className="transition-colors hover:text-white">
                For companies
              </a>
              <a href="#for-candidates" className="transition-colors hover:text-white">
                For candidates
              </a>
              <Link
                href="/company/login"
                className="transition-colors hover:text-white"
              >
                Login
              </Link>
            </nav>
          </header>

          <div className="flex flex-1 flex-col justify-end px-6 pt-20 pb-16 md:px-10 md:pb-20 lg:px-14 lg:pb-24">
            <div className="max-w-3xl">
              <p className="landing-fade-up mb-4 text-[clamp(2.75rem,9vw,6.5rem)] leading-[0.9] font-semibold tracking-[-0.04em] text-white">
                Candenix
              </p>
              <div className="landing-brand-line mb-8 h-px w-24 bg-primary-foreground/70" />
              <h1 className="landing-fade-up-delay mb-5 max-w-2xl text-[clamp(1.6rem,3.6vw,2.75rem)] leading-[1.15] font-medium tracking-tight text-white">
                Intelligent hiring starts with better interviews.
              </h1>
              <p className="landing-fade-up-delay mb-10 max-w-xl text-base leading-relaxed text-white/75 md:text-lg">
                Run structured AI interviews, review candidates with clarity,
                and hire with confidence.
              </p>
              <div className="landing-fade-up-delay-2 flex flex-wrap items-center gap-4">
                <Link
                  href="/company/signup"
                  className="group inline-flex h-12 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-300 hover:bg-primary/80 active:translate-y-px"
                >
                  Start hiring
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/candidate/login"
                  className="inline-flex h-12 items-center rounded-md border border-white/35 bg-white/5 px-5 text-sm font-semibold text-white backdrop-blur-xs transition-colors duration-300 hover:bg-white/15"
                >
                  Candidate login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* One job: how it works */}
      <section className="px-6 py-20 md:px-10 md:py-28 lg:px-14">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-4 max-w-2xl text-[clamp(1.75rem,3vw,2.5rem)] leading-tight font-semibold tracking-tight text-foreground">
            From invite to decision, in one flow.
          </h2>
          <p className="mb-14 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            Candenix helps teams run consistent interviews and review recorded
            answers without the scheduling chaos.
          </p>

          <ol className="grid gap-10 md:grid-cols-3 md:gap-12">
            {[
              {
                step: "01",
                title: "Create the role",
                body: "Set questions, timing, and branding so every candidate gets the same fair experience.",
              },
              {
                step: "02",
                title: "Invite candidates",
                body: "Share a link. Candidates complete a guided interview on their own schedule.",
              },
              {
                step: "03",
                title: "Review with clarity",
                body: "Watch responses, shortlist quickly, and move forward with a shared hiring record.",
              },
            ].map((item) => (
              <li key={item.step} className="border-t border-border pt-6">
                <p className="mb-3 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
                  {item.step}
                </p>
                <h3 className="mb-3 text-xl font-semibold tracking-tight text-foreground">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* One job: company features */}
      <section
        id="for-companies"
        className="scroll-mt-8 border-t border-border bg-background px-6 py-20 md:px-10 md:py-28 lg:px-14"
      >
        <div className="mx-auto max-w-5xl">
          <p className="mb-4 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
            For companies
          </p>
          <h2 className="mb-4 max-w-2xl text-[clamp(1.75rem,3vw,2.5rem)] leading-tight font-semibold tracking-tight text-foreground">
            Everything hiring teams need to run AI interviews.
          </h2>
          <p className="mb-14 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            From opening a role to shortlisting talent, Candenix keeps the
            process structured, branded, and easy to review.
          </p>

          <ul className="grid gap-10 sm:grid-cols-2 md:gap-x-12 md:gap-y-14">
            {companyFeatures.map((feature, index) => (
              <li key={feature.title} className="border-t border-border pt-6">
                <p className="mb-3 font-mono text-xs tracking-[0.18em] text-muted-foreground">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mb-3 text-xl font-semibold tracking-tight text-foreground">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {feature.body}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-14">
            <Link
              href="/company/signup"
              className="group inline-flex h-12 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-300 hover:bg-primary/80 active:translate-y-px"
            >
              Create company account
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* One job: candidate features */}
      <section
        id="for-candidates"
        className="scroll-mt-8 border-t border-border px-6 py-20 md:px-10 md:py-28 lg:px-14"
      >
        <div className="mx-auto max-w-5xl">
          <p className="mb-4 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
            For candidates
          </p>
          <h2 className="mb-4 max-w-2xl text-[clamp(1.75rem,3vw,2.5rem)] leading-tight font-semibold tracking-tight text-foreground">
            A clear, guided path from invite to interview.
          </h2>
          <p className="mb-14 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            Candidates get a focused experience: prepare devices, answer
            adaptive questions, and submit without scheduling friction.
          </p>

          <ul className="grid gap-10 sm:grid-cols-2 md:gap-x-12 md:gap-y-14">
            {candidateFeatures.map((feature, index) => (
              <li key={feature.title} className="border-t border-border pt-6">
                <p className="mb-3 font-mono text-xs tracking-[0.18em] text-muted-foreground">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mb-3 text-xl font-semibold tracking-tight text-foreground">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {feature.body}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-14">
            <Link
              href="/candidate/login"
              className="group inline-flex h-12 items-center gap-2 rounded-md border border-border bg-background px-5 text-sm font-semibold text-foreground transition-colors duration-300 hover:bg-muted"
            >
              Go to candidate login
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-6 py-8 md:px-10 lg:px-14">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold tracking-[0.18em] text-foreground uppercase">
            Candenix
          </p>
          <div className="flex flex-wrap gap-5 text-sm text-muted-foreground">
            <Link
              href="/company/login"
              className="transition-colors hover:text-foreground"
            >
              Company login
            </Link>
            <Link
              href="/candidate/login"
              className="transition-colors hover:text-foreground"
            >
              Candidate login
            </Link>
            <Link
              href="/terms"
              className="transition-colors hover:text-foreground"
            >
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
};

export default Home;
