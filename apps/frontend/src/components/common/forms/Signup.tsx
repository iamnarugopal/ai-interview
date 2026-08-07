"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useForm, SubmitHandler, Controller } from "react-hook-form";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
const ReactSelect = dynamic(() => import("@/components/ui/ReactSelect"), {
  ssr: false,
});
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { useGetCountriesQuery } from "@/services/common";
import { useSignupMutation } from "@/services/company";
import { SelectDataProps } from "@/types/common";

interface FormInputs {
  organization_name: string;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  confirm_password: string;
  phone_code: SelectDataProps;
  phone_number: string;
}

const Signup = () => {
  const { executeRecaptcha } = useGoogleReCaptcha();
  const { data: phoneCodeList } = useGetCountriesQuery();
  const [signup, { isLoading }] = useSignupMutation();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<FormInputs>();

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    try {
      if (!executeRecaptcha) {
        toast.error("reCAPTCHA not ready, please try again");
        return;
      }
      const recaptcha_token = await executeRecaptcha("signup");
      if (data?.password !== data?.confirm_password) {
        throw new Error("Confirm password is not matching");
      }
      const { phone_code, confirm_password, ...rest } = data;
      const body = {
        ...rest,
        country_id: Number(phone_code?.value),
        recaptcha_token,
      };
      const res = await signup(body).unwrap();
      if (res?.success) {
        toast.success(res?.message);
        router.push("/company/login");
      } else {
        throw new Error(res?.message);
      }
    } catch (err: any) {
      console.log(err);
      const errorMessage =
        err?.data?.message || err?.message || "Something went wrong!";
      toast.error(errorMessage);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          Company
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-[1.75rem]">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Start hiring with structured AI interviews.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap">
          <div className="w-full">
            <Label className="mb-1.5 block">
              Organization name<span className="text-destructive">*</span>
            </Label>
            <Input
              type="text"
              placeholder="Organization name"
              {...register("organization_name", {
                required: "Organization name is required",
              })}
            />
            {errors.organization_name &&
              typeof errors.organization_name.message === "string" && (
                <div className="form-error">
                  {errors.organization_name.message}
                </div>
              )}
          </div>
          <div className="w-full sm:w-[calc(50%-0.5rem)]">
            <Label className="mb-1.5 block">
              First name<span className="text-destructive">*</span>
            </Label>
            <Input
              type="text"
              placeholder="First name"
              {...register("first_name", {
                required: "Full name is required",
              })}
            />
            {errors.first_name &&
              typeof errors.first_name.message === "string" && (
                <div className="form-error">{errors.first_name.message}</div>
              )}
          </div>
          <div className="w-full sm:w-[calc(50%-0.5rem)] sm:ml-auto">
            <Label className="mb-1.5 block">
              Last name<span className="text-destructive">*</span>
            </Label>
            <Input
              type="text"
              placeholder="Last name"
              {...register("last_name", {
                required: "Last name is required",
              })}
            />
            {errors.last_name &&
              typeof errors.last_name.message === "string" && (
                <div className="form-error">{errors.last_name.message}</div>
              )}
          </div>
          <div className="w-full">
            <Label className="mb-1.5 block">
              Email<span className="text-destructive">*</span>
            </Label>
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
          <div className="w-full sm:w-[calc(50%-0.5rem)]">
            <Label className="mb-1.5 block">
              Password<span className="text-destructive">*</span>
            </Label>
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
              autoComplete="new-password"
            />
            {errors.password && typeof errors.password.message === "string" && (
              <div className="form-error">{errors.password.message}</div>
            )}
          </div>
          <div className="w-full sm:w-[calc(50%-0.5rem)] sm:ml-auto">
            <Label className="mb-1.5 block">
              Confirm password<span className="text-destructive">*</span>
            </Label>
            <Input
              type="password"
              placeholder="Confirm password"
              {...register("confirm_password", {
                required: "Confirm password is required",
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
          <div className="w-full sm:w-[calc(50%-0.5rem)]">
            <Label className="mb-1.5 block">
              Phone code<span className="text-destructive">*</span>
            </Label>
            <Controller
              control={control}
              name="phone_code"
              rules={{ required: "Phone code is required" }}
              render={({ field }) => (
                <ReactSelect
                  {...field}
                  options={phoneCodeList}
                  placeholder="Phone code"
                  instanceId="phone_code"
                  onChange={field.onChange}
                />
              )}
            />
            {errors.phone_code &&
              typeof errors.phone_code.message === "string" && (
                <div className="form-error">{errors.phone_code.message}</div>
              )}
          </div>
          <div className="w-full sm:w-[calc(50%-0.5rem)] sm:ml-auto">
            <Label className="mb-1.5 block">
              Phone number<span className="text-destructive">*</span>
            </Label>
            <Input
              type="text"
              placeholder="Phone number"
              {...register("phone_number", {
                required: "Phone number is required",
                pattern: {
                  value: /^[0-9]{6,15}$/,
                  message: "Enter valid phone number only",
                },
              })}
            />
            {errors.phone_number &&
              typeof errors.phone_number.message === "string" && (
                <div className="form-error">{errors.phone_number.message}</div>
              )}
          </div>

          <div className="w-full pt-1">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? "Creating account..." : "Create account"}
            </Button>
          </div>
          <div className="relative w-full overflow-hidden text-center text-sm text-muted-foreground">
            <span className="relative after:absolute after:top-1/2 after:right-full after:mr-5 after:block after:h-px after:w-96 after:bg-border after:content-[''] before:absolute before:top-1/2 before:left-full before:ml-5 before:block before:h-px before:w-96 before:bg-border before:content-['']">
              or
            </span>
          </div>
          <p className="w-full text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link className="font-semibold text-primary hover:underline" href="/company/login">
              Sign in
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
};

export default Signup;
