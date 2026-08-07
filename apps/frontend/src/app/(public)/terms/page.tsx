import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | Candenix",
  description: "Terms of Service for using Candenix.",
};

const sections = [
  {
    title: "1. Agreement",
    body: "By accessing or using Candenix (“Service”), you agree to these Terms of Service. If you are using the Service on behalf of a company, you confirm that you have authority to bind that company to these terms.",
  },
  {
    title: "2. The Service",
    body: "Candenix provides tools for creating, inviting, conducting, and reviewing AI-assisted interview workflows. Features may change over time as we improve the product. We do not guarantee uninterrupted availability, and temporary downtime may occur for maintenance or unforeseen issues.",
  },
  {
    title: "3. Accounts",
    body: "You are responsible for keeping your login credentials secure and for activity under your account. Provide accurate information when registering, and notify us promptly if you suspect unauthorized access. We may suspend or terminate accounts that violate these terms or pose a security risk.",
  },
  {
    title: "4. Company and candidate use",
    body: "Companies may create interview experiences, invite candidates, and review responses for hiring decisions. Candidates may create accounts, accept invitations, and complete interviews. You must use the Service only for lawful recruiting and employment-related purposes and in compliance with applicable employment and privacy laws.",
  },
  {
    title: "5. Interviews, recordings, and content",
    body: "Interview sessions may include audio, video, screen capture, transcripts, and related evaluation data. Companies are responsible for obtaining any required notices or consents from candidates. You retain rights to content you submit, and you grant Candenix a limited license to host, process, and display that content as needed to operate the Service.",
  },
  {
    title: "6. Acceptable use",
    body: "You may not misuse the Service, including by attempting to reverse engineer it, disrupt its operation, scrape data without permission, upload malware, impersonate others, discriminate unlawfully, or use interview materials for purposes unrelated to legitimate hiring evaluation.",
  },
  {
    title: "7. Intellectual property",
    body: "Candenix, including its branding, software, and documentation, remains our property or that of our licensors. These terms do not transfer ownership of our IP to you. Feedback you provide may be used to improve the Service without obligation to you.",
  },
  {
    title: "8. Privacy",
    body: "Use of the Service involves processing personal data necessary for authentication, interviews, and hiring workflows. How we handle data is described in our privacy practices. Companies remain responsible for their own privacy notices to candidates where required.",
  },
  {
    title: "9. Disclaimers",
    body: "The Service is provided “as is” and “as available.” AI-assisted outputs are tools to support human decision-making and may be incomplete or incorrect. Hiring decisions remain the responsibility of the company user. To the fullest extent permitted by law, we disclaim warranties of merchantability, fitness for a particular purpose, and non-infringement.",
  },
  {
    title: "10. Limitation of liability",
    body: "To the fullest extent permitted by law, Candenix and its affiliates are not liable for indirect, incidental, special, consequential, or punitive damages, or for lost profits, revenue, data, or goodwill, arising from your use of the Service. Our aggregate liability for claims relating to the Service is limited to the amounts you paid us for the Service in the twelve months before the claim.",
  },
  {
    title: "11. Termination",
    body: "You may stop using the Service at any time. We may suspend or end access if you breach these terms, if required by law, or if we discontinue the Service. Provisions that by nature should survive termination will continue to apply.",
  },
  {
    title: "12. Changes",
    body: "We may update these terms from time to time. Continued use of the Service after changes become effective constitutes acceptance of the updated terms. Material changes will be communicated through the Service or by other reasonable means when practical.",
  },
  {
    title: "13. Contact",
    body: "Questions about these Terms of Service can be sent to the support contact published on the Candenix website.",
  },
];

const TermsPage = () => {
  return (
    <main className="min-h-svh bg-muted text-foreground">
      <header className="border-b border-border bg-background/80 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5 md:px-10 lg:px-14">
          <Link href="/" className="w-fit">
            <Image
              src="/images/logo.svg"
              width={150}
              height={34}
              alt="Candenix"
              priority
            />
          </Link>
          <nav className="flex items-center gap-5 text-sm text-muted-foreground">
            <Link
              href="/company/login"
              className="transition-colors hover:text-foreground"
            >
              Company
            </Link>
            <Link
              href="/candidate/login"
              className="transition-colors hover:text-foreground"
            >
              Candidate
            </Link>
          </nav>
        </div>
      </header>

      <section className="px-6 py-14 md:px-10 md:py-20 lg:px-14">
        <div className="mx-auto max-w-3xl">
          <p className="mb-3 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
            Legal
          </p>
          <h1 className="mb-3 text-[clamp(1.75rem,3vw,2.5rem)] leading-tight font-semibold tracking-tight">
            Terms of Service
          </h1>
          <p className="mb-12 text-sm text-muted-foreground">
            Last updated August 7, 2026
          </p>

          <div className="space-y-10">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="mb-3 text-lg font-semibold tracking-tight text-foreground">
                  {section.title}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
                  {section.body}
                </p>
              </section>
            ))}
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
              href="/"
              className="transition-colors hover:text-foreground"
            >
              Home
            </Link>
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
          </div>
        </div>
      </footer>
    </main>
  );
};

export default TermsPage;
