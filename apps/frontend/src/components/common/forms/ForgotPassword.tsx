"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";
import Link from "next/link";
import { useForm, SubmitHandler } from "react-hook-form";
import { toast } from "react-toastify";
import { useForgotPasswordMutation } from "@/services/company";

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
  const [forgotPassword, { isLoading, error }] = useForgotPasswordMutation();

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
    <div className="bg-white rounded-lg shadow-2xl p-5 sm:p-10">
      <div className="mb-10">
        <Image
          src="/images/logo.svg"
          width={280}
          height={65}
          alt="Logo"
          priority
          className="mx-auto"
        />
      </div>

      <div className="mb-4 text-center font-bold">
        <h6>Forgot Password?</h6>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-5">
          <div>
            <Label>Email</Label>
            <Input
              type="email"
              placeholder="Email"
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
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? "Sending..." : "Send Reset Link"}
            </Button>
          </div>
          <div className="relative text-center overflow-hidden">
            <span className="relative after:content-[''] after:w-96 after:bg-gray-200 after:h-px after:block after:absolute after:right-full after:mr-5 after:top-1/2  before:content-[''] before:w-96 before:bg-gray-200 before:h-[1px] before:block before:absolute before:left-full before:ml-5 before:top-1/2">
              Or
            </span>
          </div>
          <div className="text-center text-sm">
            Don't have an account?{" "}
            <Link className="text-primary font-bold" href="/company/signup">
              Signup
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ForgotPassword;
