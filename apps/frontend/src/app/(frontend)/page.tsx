import { Button } from "@/components/ui/button";
import Link from "next/link";
import { redirect } from "next/navigation";
import React from "react";

const Home = () => {

  redirect('/login');

  return (
    <>
      <section className="py-5 lg:py-6 bg-gray-50 min-h-[80vh]">
        <div className="container">
          <div className="bg-white border rounded-md p-10 text-center">
            <h3 className="font-semibold mb-10 h1">Homepage</h3>
            <Button
              variant={"outline"}
              size={"lg"}
              asChild
            >
              <Link href="/company/jobs">Go to jobs</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
};

export default Home;
