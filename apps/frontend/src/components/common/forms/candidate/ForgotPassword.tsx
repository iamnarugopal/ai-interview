"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useForm, SubmitHandler } from "react-hook-form";
import { toast } from "react-toastify";
import { useCandidateForgotPasswordMutation } from "@/services/candidate";

interface FormInputs {
  email: string;
}

const ForgotPassword = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInputs>();
  const [forgotPassword, { isLoading }] =
    useCandidateForgotPasswordMutation();

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    try {
      const res = await forgotPassword(data).unwrap();
      if (res?.success) {
        toast.success(res?.message);
        reset();
      } else {
        throw new Error(res?.message);
      }
    } catch (err: any) {
      console.log("err?.message", err?.message);
      const errorMessage =
        err?.data?.message || err?.message || "Something went wrong!";
      toast.error(errorMessage);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          Candidate
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-[1.75rem]">
          Forgot password?
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter your email and we&apos;ll send a reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-5">
          <div>
            <Label className="mb-1.5 block">Email</Label>
            <Input
              type="email"
              placeholder="you@example.com"
              {...register("email", {
                required: "Email is required",
              })}
            />
            {errors.email && typeof errors.email.message === "string" && (
              <div className="form-error">{errors.email.message}</div>
            )}
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading ? "Sending..." : "Send reset link"}
          </Button>
          <div className="relative overflow-hidden text-center text-sm text-muted-foreground">
            <span className="relative after:absolute after:top-1/2 after:right-full after:mr-5 after:block after:h-px after:w-96 after:bg-border after:content-[''] before:absolute before:top-1/2 before:left-full before:ml-5 before:block before:h-px before:w-96 before:bg-border before:content-['']">
              or
            </span>
          </div>
          <p className="text-center text-sm text-muted-foreground">
            Remember your password?{" "}
            <Link
              className="font-semibold text-primary hover:underline"
              href="/candidate/login"
            >
              Sign in
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
};

export default ForgotPassword;
