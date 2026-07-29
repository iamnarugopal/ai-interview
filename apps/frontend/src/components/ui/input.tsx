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
              ? "p-0 file:h-full file:bg-gray-100 hover:file:bg-gray-200 file:mr-3 file:px-3 file:py-1 file:text-black file:border-0 file:text-sm file:font-medium"
              : "px-3 py-1"
          } flex h-10 w-full border border-input rounded-md  bg-transparent  transition-colors  placeholder:text-gray-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 focus:border-primary read-only:bg-gray-50`,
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
