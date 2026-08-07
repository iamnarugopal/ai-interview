import Loader from "@/components/ui/loader";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

type AuthRole = "company" | "candidate";

const copy: Record<
  AuthRole,
  { eyebrow: string; title: string; body: string; switchHref: string; switchLabel: string }
> = {
  company: {
    eyebrow: "Company access",
    title: "Intelligent hiring starts with better interviews.",
    body: "Create roles, invite candidates, and review recorded answers in one clear flow.",
    switchHref: "/candidate/login",
    switchLabel: "Candidate login",
  },
  candidate: {
    eyebrow: "Candidate access",
    title: "Show up prepared. Interview on your schedule.",
    body: "Complete guided AI interviews anytime and give hiring teams a clear view of your skills.",
    switchHref: "/company/login",
    switchLabel: "Company login",
  },
};

const AuthLayout = ({
  role,
  children,
  wide = false,
}: {
  role: AuthRole;
  children: ReactNode;
  wide?: boolean;
}) => {
  const content = copy[role];

  return (
    <Suspense fallback={<Loader isFull={true} />}>
      <section className="min-h-svh w-full bg-muted lg:grid lg:grid-cols-2">
        <div className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between">
          <Image
            src="/images/landing-hero.jpg"
            alt=""
            fill
            priority
            className="object-cover object-[center_30%]"
            sizes="50vw"
          />
          <div className="absolute inset-0 bg-linear-to-br from-[#0b1c24]/92 via-[#0b1c24]/78 to-[#0b1c24]/55" />
          <div className="absolute inset-0 bg-linear-to-t from-[#0b1c24]/80 via-transparent to-[#0b1c24]/30" />

          <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
            <Link href="/" className="w-fit">
              <Image
                src="/images/logo-white.svg"
                width={180}
                height={42}
                alt="Candenix"
                priority
              />
            </Link>

            <div className="max-w-md space-y-5">
              <p className="text-xs font-semibold tracking-[0.18em] text-white/55 uppercase">
                {content.eyebrow}
              </p>
              <div className="h-px w-16 bg-primary-foreground/60" />
              <h1 className="text-[clamp(1.75rem,2.8vw,2.5rem)] leading-[1.15] font-semibold tracking-tight text-white">
                {content.title}
              </h1>
              <p className="text-sm leading-relaxed text-white/70 md:text-base">
                {content.body}
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 text-sm text-white/55">
              <p className="font-semibold tracking-[0.14em] text-white/70 uppercase">
                Candenix
              </p>
              <Link
                href={content.switchHref}
                className="transition-colors hover:text-white"
              >
                {content.switchLabel}
              </Link>
            </div>
          </div>
        </div>

        <div className="flex min-h-svh flex-col">
          <header className="flex items-center justify-between px-6 py-5 lg:hidden">
            <Link href="/">
              <Image
                src="/images/logo.svg"
                width={140}
                height={32}
                alt="Candenix"
                priority
              />
            </Link>
            <Link
              href={content.switchHref}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {content.switchLabel}
            </Link>
          </header>

          <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
            <div className={`w-full ${wide ? "max-w-xl" : "max-w-sm"}`}>
              {children}
            </div>
          </div>
        </div>
      </section>
    </Suspense>
  );
};

export default AuthLayout;
