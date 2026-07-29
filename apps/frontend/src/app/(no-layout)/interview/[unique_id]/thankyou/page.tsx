"use client";
import { useGetCandidateInviteJobDetailQuery } from "@/services/candidate";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useEffect } from "react";
import { toast } from "react-toastify";

interface ThankYouProps {
  params: Promise<{ unique_id: string }>;
}

const ThankYou: React.FC<ThankYouProps> = ({ params }: ThankYouProps) => {
  const router = useRouter();
  const resolvedParams = React.use(params);
  const unique_id = resolvedParams?.unique_id;

  const {
    data: jobDetail,
    isLoading: isJobDetailLoading,
    isError,
    error,
  } = useGetCandidateInviteJobDetailQuery(Number(unique_id));

  useEffect(() => {
    if (!jobDetail || !jobDetail?.data?.invitationDetail) return;

    const { expiry_date, status } = jobDetail?.data?.invitationDetail;

    if (expiry_date && new Date(expiry_date) < new Date()) {
      router.push(`/interview/${unique_id}/expired`);
      return;
    }
  }, [jobDetail, router, unique_id]);

  // ─── Guard: API error → redirect to expired ───────────────────────────────
  useEffect(() => {
    if (!isError || !error) return;
    if ("data" in error && error.data) {
      const err = error.data as { message?: string };
      if (err?.message) {
        toast.error(err.message);
      }
    }
    router.push(`/interview/${unique_id}/expired`);
  }, [isError, error, router, unique_id]);

  return (
    <section className="bg-gray-50 py-10 lg:py-10 min-h-screen items-center flex">
      <div className="container">
        <div className="flex justify-center">
          <div className="sm:w-125">
            <div className="bg-white rounded-lg shadow-2xl p-5 sm:p-10 text-center">
              {jobDetail?.data?.jobDetail?.theme?.logo && (
                <div className="mb-10 relative text-center">
                  <Image
                    src={jobDetail?.data?.jobDetail?.theme?.logo}
                    width={150}
                    height={60}
                    alt="Logo"
                    priority
                    className="mx-auto object-contain w-auto h-auto"
                    sizes={"150px"}
                  />
                </div>
              )}
              {/* <div className="bg-gray-100 animate-pulse h-20 w-40 mx-auto rounded-xl"></div> */}
              <div>
                <div className="text-5xl mb-3">🎉</div>
                <h4 className="font-bold mb-4">Done!</h4>
                <p className="text-gray-500">
                  Thank you for doing the interview, we will contact you
                  shortly.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ThankYou;
