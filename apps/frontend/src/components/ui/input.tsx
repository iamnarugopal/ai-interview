import * as React from "react";

import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          `${
            type === "file"
              ? "p-0 file:mr-3 file:h-full file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm file:font-medium file:text-foreground hover:file:bg-secondary"
              : "px-3 py-1"
          } flex h-10 w-full rounded-md border border-input bg-transparent transition-colors placeholder:text-muted-foreground focus-visible:outline-hidden focus:border-primary disabled:cursor-not-allowed disabled:bg-muted/50 disabled:opacity-50 read-only:cursor-default read-only:bg-muted/50 read-only:text-muted-foreground`,
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
