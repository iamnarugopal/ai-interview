import { Button } from "@/components/ui/button";
import { SearchX } from "lucide-react";
import Link from "next/link";
import React from "react";

const NotFound = () => {
  return (
    <section className="py-16 lg:py-24">
      <div className="container">
        <div className="mx-auto flex max-w-md flex-col items-center text-center">
          <div className="relative mb-8 flex size-24 items-center justify-center">
            <div
              aria-hidden
              className="absolute inset-0 rounded-full border border-border bg-muted/40"
            />
            <div
              aria-hidden
              className="absolute inset-2.5 rounded-full border border-dashed border-border"
            />
            <SearchX
              className="relative size-10 text-muted-foreground"
              strokeWidth={1.5}
              aria-hidden
            />
          </div>
          <h1 className="mb-3 text-2xl font-semibold tracking-tight text-foreground">
            Page not found
          </h1>
          <p className="mb-8 text-sm leading-relaxed text-muted-foreground">
            The page you&apos;re looking for does not seem to exist.
          </p>
          <Button asChild>
            <Link href="/">Go to home</Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default NotFound;
