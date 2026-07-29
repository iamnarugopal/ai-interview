import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import React from "react";

const NotFound = () => {
  return (
    <>
      <section className="py-5 lg:py-10">
        <div className="container">
          <div className="text-center">
            <div className="mb-4 lg:mb-8">
              <Image
                src="/images/not-found.png"
                width={256}
                height={256}
                alt="Not Found"
                className="mx-auto"
              />
            </div>
            <div className="flex flex-col gap-4">
              <h1 className="h3 fw-bold">Page Not Found</h1>
              <p>The page you're looking for does not seem to exist.</p>
              <div className="mt-5">
                <Button className="rounded-full" asChild>
                  <Link className="" href="/">
                    Go to home
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default NotFound;
