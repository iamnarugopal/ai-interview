"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  const [resetPassword, { isLoading }] = useCandidateResetPasswordMutation();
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
    <div>
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          Candidate
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-[1.75rem]">
          Reset password
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Choose a new password for your account.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-5">
          <div>
            <Label className="mb-1.5 block">Password</Label>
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
            <Label className="mb-1.5 block">Confirm password</Label>
            <Input
              type="password"
              placeholder="Confirm password"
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
          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading ? "Saving..." : "Update password"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default ResetPassword;
