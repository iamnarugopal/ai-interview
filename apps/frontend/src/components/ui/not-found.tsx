import { SearchX } from "lucide-react";
import React from "react";

interface NotFoundProps {
  title?: string;
}

const NotFound: React.FC<NotFoundProps> = ({ title = "Data not found" }) => {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      <div className="relative mb-5 flex size-20 items-center justify-center">
        <div
          aria-hidden
          className="absolute inset-0 rounded-full border border-border bg-muted/50"
        />
        <div
          aria-hidden
          className="absolute inset-2 rounded-full border border-dashed border-border"
        />
        <SearchX
          className="relative size-8 text-muted-foreground"
          strokeWidth={1.5}
          aria-hidden
        />
      </div>
      <p className="max-w-sm text-sm font-medium tracking-wide text-muted-foreground">
        {title}
      </p>
    </div>
  );
};

export default NotFound;
