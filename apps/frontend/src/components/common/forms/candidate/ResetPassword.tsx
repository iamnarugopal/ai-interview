"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";
import { useForm, SubmitHandler } from "react-hook-form";
import { toast } from "react-toastify";
import { useCandidateResetPasswordMutation } from "@/services/candidate";
import { useRouter } from "next/navigation";

interface Props {
  token: string;
}

interface FormInputs {
  password: string;
  confirm_password: string;
}

const ResetPassword = ({ token }: Props) => {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormInputs>();
  const router = useRouter();
  const [resetPassword, { isLoading, error }] = useCandidateResetPasswordMutation();
  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    try {
      if (data?.password !== data?.confirm_password) {
        throw new Error("Confirm password not matching");
      }
      const res = await resetPassword({
        password: data?.confirm_password,
        token,
      }).unwrap();

      if (res?.success) {
        toast.success(res?.message);
        reset();
        router.push("/candidate/login");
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
          SECURE RESET
        </span>
        <h2 className="font-display text-2xl text-[#0B0C0E] mt-1 uppercase">
          Create a New Password
        </h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-5">
          <div>
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              Password
            </Label>
            <Input
              type="password"
              placeholder="Password"
              className="border-0 border-b-2 border-[#E8E6E1] rounded-none px-0 focus-visible:ring-0 focus-visible:border-[#0B0C0E] bg-transparent"
              {...register("password", {
                required: "Password is required",
                minLength: {
                  value: 6,
                  message: "The password field must be at least 6 characters.",
                },
              })}
            />
            {errors.password && typeof errors.password.message === "string" && (
              <div className="form-error">{errors.password.message}</div>
            )}
          </div>
          <div>
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              Confirm Password
            </Label>
            <Input
              type="password"
              placeholder="Confirm Password"
              className="border-0 border-b-2 border-[#E8E6E1] rounded-none px-0 focus-visible:ring-0 focus-visible:border-[#0B0C0E] bg-transparent"
              {...register("confirm_password", {
                required: "Confirm Password is required",
                minLength: {
                  value: 6,
                  message: "The password field must be at least 6 characters.",
                },
                validate: (val) =>
                  watch("password") === val || "Confirm password not matching.",
              })}
            />
            {errors.confirm_password &&
              typeof errors.confirm_password.message === "string" && (
                <div className="form-error">
                  {errors.confirm_password.message}
                </div>
              )}
          </div>
          <div className="text-center">
            <Button
              type="submit"
              size="lg"
              className="w-full rounded-none text-xs tracking-widest uppercase"
              disabled={isLoading}
            >
              {isLoading ? "Submitting..." : "Submit"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ResetPassword;
