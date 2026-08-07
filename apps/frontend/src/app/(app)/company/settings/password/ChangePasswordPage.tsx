"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitHandler, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { useChangePasswordMutation } from "@/services/company";

interface FormInputs {
  current_password: string;
  password: string;
  password_confirmation: string;
}

const ChangePasswordPage = () => {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormInputs>();
  const [changePassword, { isLoading, error }] = useChangePasswordMutation();

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    try {
      const res = await changePassword({
        old_password: data?.current_password,
        new_password: data?.password_confirmation,
      }).unwrap();
      if (res?.success) {
        toast.success(res?.message);
        reset();
      } else {
        const errorMessage = res?.message || "Something went wrong!";
        throw new Error(errorMessage);
      }
    } catch (err: unknown) {
      console.log(err);
      const error = err as { data?: { message?: string } };
      const errorMessage = error?.data?.message || "Something went wrong!";
      toast.error(errorMessage);
    }
  };

  return (
    <div className="rounded-xl border border-white/8 bg-[#111a22] p-3 md:p-6">
      <h5 className="font-semibold mb-4 md:mb-6">Change Password</h5>
      <form onSubmit={handleSubmit(onSubmit)} autoComplete="new-password">
        <div className="flex flex-wrap -m-3">
          <div className="w-full p-3">
            <Label>
              Current Password<span className="text-destructive">*</span>
            </Label>
            <Input
              type="password"
              {...register("current_password", {
                required: "Current password is required",
              })}
            />
            {errors?.current_password && (
              <div className="form-error">
                {errors?.current_password?.message}
              </div>
            )}
          </div>
          <div className="w-full p-3">
            <Label>
              New Password<span className="text-destructive">*</span>
            </Label>
            <Input
              type="password"
              {...register("password", {
                required: "New password is required",
                minLength: {
                  value: 6,
                  message: "The password field must be at least 6 characters.",
                },
              })}
            />
            {errors?.password && (
              <div className="form-error">{errors?.password?.message}</div>
            )}
          </div>
          <div className="w-full p-3">
            <Label>
              Confirm Password<span className="text-destructive">*</span>
            </Label>
            <Input
              type="password"
              {...register("password_confirmation", {
                required: "Confirm password is required",
                minLength: {
                  value: 6,
                  message: "The password field must be at least 6 characters.",
                },
                validate: (val) =>
                  watch("password") === val || "Confirm password not matching",
              })}
            />
            {errors?.password_confirmation && (
              <div className="form-error">
                {errors?.password_confirmation?.message}
              </div>
            )}
          </div>
          <div className="w-full p-3">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Changing..." : "Change Password"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ChangePasswordPage;
