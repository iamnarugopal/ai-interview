import React from "react";
import Loader from "@/components/ui/loader";
import Image from "next/image";
import { Suspense } from "react";

const CandidateLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  return (
    <Suspense fallback={<Loader isFull={true} />}>
      <section className="min-h-screen w-full lg:grid lg:grid-cols-2 bg-[#FAFAF8]">
        <div className="relative hidden lg:flex flex-col justify-between bg-[#0B0C0E] p-12 overflow-hidden">
          <div className="relative w-fit">
            <Image
              src="/images/logo.svg"
              width={180}
              height={42}
              alt="TalentCam"
              priority
              className=""
            />
          </div>

          <div className="space-y-6 max-w-sm">
            <h1 className="font-display text-3xl leading-tight text-white">
              One interview. <br />Infinite possibilities.
            </h1>
            <p className="text-sm text-white/50">
              Complete AI-powered interviews anytime, anywhere. Every response
              helps showcase your skills, communication, and potential.
            </p>
          </div>

          <p className="font-mono text-[10px] tracking-widest text-white/30">
            TALENTCAM / CANDIDATE ACCESS
          </p>
        </div>
        <div className="flex items-center justify-center p-6 sm:p-12">
          {children}
        </div>
      </section>
    </Suspense>
  );
};

export default CandidateLayout;
