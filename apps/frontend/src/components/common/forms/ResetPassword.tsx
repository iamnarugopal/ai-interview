"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";
import { useForm, SubmitHandler } from "react-hook-form";
import { toast } from "react-toastify";
import { useResetPasswordMutation } from "@/services/company";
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
  const [resetPassword, { isLoading, error }] = useResetPasswordMutation();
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
        router.push("/company/login");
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
        <h6>Reset Password</h6>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-5">
          <div>
            <Label>Password</Label>
            <Input
              type="password"
              placeholder="Password"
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
            <Label>Confirm Password</Label>
            <Input
              type="password"
              placeholder="Confirm Password"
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
              className="w-full"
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
