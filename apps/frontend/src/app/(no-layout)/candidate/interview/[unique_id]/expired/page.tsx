import Image from "next/image";
import React from "react";

interface ExpiredProps {
  params: Promise<{ unique_id: string }>;
}

const Expired: React.FC<ExpiredProps> = ({ params }: ExpiredProps) => {
  return (
    <section className="bg-gray-50 py-10 lg:py-10 min-h-screen items-center flex">
      <div className="container">
        <div className="flex justify-center">
          <div className="sm:w-125">
            <div className="bg-white rounded-lg shadow-2xl p-5 sm:p-10 text-center">
              <div className="mb-5 md:mb-10 flex justify-center">
                <Image
                  src={"/images/logo.svg"}
                  width={150}
                  height={60}
                  alt="Logo"
                  priority
                  className="h-15 w-auto object-contain"
                  sizes="(max-width: 768px) 100px, 200px"
                />
              </div>
              {/* <div className="bg-gray-100 animate-pulse h-20 w-40 mx-auto rounded-xl"></div> */}
              <div>
                <div className="text-5xl mb-3">🚫</div>
                <h4 className="font-bold mb-4">Oops! Deadline is passed.</h4>
                <p className="text-gray-500">
                  It looks like the deadline has passed to complete this
                  interview.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Expired;
