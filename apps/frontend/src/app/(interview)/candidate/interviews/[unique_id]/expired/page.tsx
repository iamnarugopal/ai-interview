import { SearchX } from "lucide-react";
import Image from "next/image";
import React from "react";

interface ExpiredProps {
  params: Promise<{ unique_id: string }>;
}

const Expired: React.FC<ExpiredProps> = () => {
  return (
    <section className="flex min-h-svh items-center bg-[#0b1218] py-10 text-[#e8eef2]">
      <div className="container">
        <div className="mx-auto max-w-md rounded-xl border border-white/8 bg-[#111a22] p-6 text-center sm:p-10">
          <div className="mb-6 flex justify-center">
            <Image
              src="/images/logo-white.svg"
              width={150}
              height={60}
              alt="Logo"
              priority
              className="h-12 w-auto object-contain"
            />
          </div>

          <div className="relative mx-auto mb-5 flex size-16 items-center justify-center">
            <div
              aria-hidden
              className="absolute inset-0 rounded-full border border-white/8 bg-white/3"
            />
            <SearchX
              className="relative size-7 text-slate-400"
              strokeWidth={1.5}
            />
          </div>

          <h4 className="mb-3 text-xl font-semibold tracking-tight text-slate-50">
            Deadline passed
          </h4>
          <p className="text-sm leading-relaxed text-slate-400">
            It looks like the deadline has passed to complete this interview.
          </p>
        </div>
      </div>
    </section>
  );
};

export default Expired;
