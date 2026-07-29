import Image from "next/image";
import React from "react";
import Portal from "@/components/ui/portal";
import { cn } from "@/lib/utils";

interface LoaderProps {
  loaderText?: string;
  isFull?: boolean;
  isTextHide?: boolean;
  loaderClass?: string;
}

const LoaderElement = ({
  loaderText,
  isTextHide,
  loaderClass,
}: LoaderProps) => (
  <div
    className={cn(
      "flex flex-col justify-center h-full gap-3 text-center",
      loaderClass
    )}
  >
    <div>
      <Image
        src="/images/loader.svg"
        className="mx-auto"
        alt="Loader"
        width={100}
        height={100}
      />
    </div>
    {!isTextHide && <div className="font-medium">{loaderText}</div>}
  </div>
);

const Loader: React.FC<LoaderProps> = ({
  loaderText = "Loading...",
  isFull = false,
  isTextHide = false,
  loaderClass,
}) => {
  return isFull ? (
    <Portal>
      <div className="fixed top-0 left-0 z-60 w-screen text-white h-screen flex items-center justify-center bg-black/70">
        <LoaderElement
          loaderText={loaderText}
          isTextHide={isTextHide}
          loaderClass={loaderClass}
        />
      </div>
    </Portal>
  ) : (
    <LoaderElement
      loaderText={loaderText}
      isTextHide={isTextHide}
      loaderClass={loaderClass}
    />
  );
};

export default Loader;
