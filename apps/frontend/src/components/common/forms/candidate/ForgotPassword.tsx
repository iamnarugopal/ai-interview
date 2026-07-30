"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";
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
  const [forgotPassword, { isLoading, error }] = useCandidateForgotPasswordMutation();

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
    <div className="w-full max-w-sm">
      <div className="mb-8 lg:hidden">
        <Image
          src="/images/logo.svg"
          width={160}
          height={38}
          alt="Candenix"
          priority
        />
      </div>

      <div className="mb-8">
        <span className="text-xs tracking-[0.2em] text-primary">
          ACCOUNT RECOVERY
        </span>
        <h2 className="font-display text-2xl text-[#0B0C0E] mt-1 uppercase">
          Forgot Your Password?
        </h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-5">
          <div>
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              Email
            </Label>
            <Input
              type="email"
              placeholder="Email"
              className="border-0 border-b-2 border-[#E8E6E1] rounded-none px-0 focus-visible:ring-0 focus-visible:border-[#0B0C0E] bg-transparent"
              {...register("email", {
                required: "Email is required",
              })}
            />
            {errors.email && typeof errors.email.message === "string" && (
              <div className="form-error">{errors.email.message}</div>
            )}
          </div>
          <div className="text-center">
            <Button
              type="submit"
              size="lg"
              className="w-full rounded-none text-xs tracking-widest uppercase"
              disabled={isLoading}
            >
              {isLoading ? "Sending..." : "Send Reset Link"}
            </Button>
          </div>
          <div className="relative text-center overflow-hidden">
            <span className="relative font-mono text-[11px] tracking-widest text-[#6B6D70] after:content-[''] after:w-96 after:bg-[#E8E6E1] after:h-px after:block after:absolute after:right-full after:mr-5 after:top-1/2 before:content-[''] before:w-96 before:bg-[#E8E6E1] before:h-px before:block before:absolute before:left-full before:ml-5 before:top-1/2">
              OR
            </span>
          </div>

          <div className="text-center text-sm text-[#6B6D70]">
            Don't have an account?{" "}
            <Link
              className="text-primary font-semibold underline decoration-primary underline-offset-4"
              href="/candidate/signup"
            >
              Signup
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ForgotPassword;
