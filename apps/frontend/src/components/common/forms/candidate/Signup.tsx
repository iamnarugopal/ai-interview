"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";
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
import { useCandidateSignupMutation } from "@/services/candidate";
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
  const [signup, { isLoading, error }] = useCandidateSignupMutation();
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
        router.push("/candidate/login");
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
    <div className="w-full max-w-xl">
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
          CREATE ACCOUNT
        </span>
        <h2 className="font-display text-2xl text-[#0B0C0E] mt-1 uppercase">
          Join Candenix
        </h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col -m-2 sm:flex-wrap sm:flex-row">
          <div className="w-full sm:w-1/2 p-2">
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              First Name<span className="text-destructive">*</span>
            </Label>
            <Input
              type="text"
              placeholder="Full Name"
              className="border-0 border-b-2 border-[#E8E6E1] rounded-none px-0 focus-visible:ring-0 focus-visible:border-[#0B0C0E] bg-transparent"
              {...register("first_name", {
                required: "Full name is required",
              })}
            />
            {errors.first_name &&
              typeof errors.first_name.message === "string" && (
                <div className="form-error">{errors.first_name.message}</div>
              )}
          </div>
          <div className="w-full sm:w-1/2 p-2">
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              Last Name<span className="text-destructive">*</span>
            </Label>
            <Input
              type="text"
              placeholder="Last Name"
              className="border-0 border-b-2 border-[#E8E6E1] rounded-none px-0 focus-visible:ring-0 focus-visible:border-[#0B0C0E] bg-transparent"
              {...register("last_name", {
                required: "Last name is required",
              })}
            />
            {errors.last_name &&
              typeof errors.last_name.message === "string" && (
                <div className="form-error">{errors.last_name.message}</div>
              )}
          </div>
          <div className="w-full p-2">
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              Email<span className="text-destructive">*</span>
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
          <div className="w-full sm:w-1/2 p-2">
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              Password<span className="text-destructive">*</span>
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
              autoComplete="new-password"
            />
            {errors.password && typeof errors.password.message === "string" && (
              <div className="form-error">{errors.password.message}</div>
            )}
          </div>
          <div className="w-full sm:w-1/2 p-2">
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              Confirm Password<span className="text-destructive">*</span>
            </Label>
            <Input
              type="password"
              placeholder="Confirm Password"
              className="border-0 border-b-2 border-[#E8E6E1] rounded-none px-0 focus-visible:ring-0 focus-visible:border-[#0B0C0E] bg-transparent"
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
          <div className="w-full sm:w-1/2 p-2">
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              Phone Code<span className="text-destructive">*</span>
            </Label>
            <Controller
              control={control}
              name="phone_code"
              rules={{ required: "Phone code is required" }}
              render={({ field }) => (
                <ReactSelect
                  {...field}
                  options={phoneCodeList}
                  placeholder="Phone Code"
                  instanceId="phone_code"
                  onChange={field.onChange}
                  isBottomBorderOnly
                  styles={{
                    control: (baseStyles, state) => ({
                      ...baseStyles,
                      backgroundColor: "transparent",
                      boxShadow: "none",
                      border: "none",
                      borderRadius: 0,
                      borderBottom: state.isFocused
                        ? "2px solid #000"
                        : "2px solid var(--input)",
                      "&:hover": {
                        borderColor: "none",
                      },
                      minHeight: "40px",
                    }),
                  }}
                />
              )}
            />
            {errors.phone_code &&
              typeof errors.phone_code.message === "string" && (
                <div className="form-error">{errors.phone_code.message}</div>
              )}
          </div>
          <div className="w-full sm:w-1/2 p-2">
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              Phone Number<span className="text-destructive">*</span>
            </Label>
            <Input
              type="text"
              className="border-0 border-b-2 border-[#E8E6E1] rounded-none px-0 focus-visible:ring-0 focus-visible:border-[#0B0C0E] bg-transparent"
              placeholder="Phone Number"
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

          <div className="text-center p-2 w-full">
            <Button
              type="submit"
              size="lg"
              className="w-full rounded-none text-xs tracking-widest uppercase"
              disabled={isLoading}
            >
              {isLoading ? "Signing up..." : "Signup"}
            </Button>
          </div>
          <div className="w-full p-2">
            <div className="relative text-center overflow-hidden">
              <span className="relative font-mono text-[11px] tracking-widest text-[#6B6D70] after:content-[''] after:w-96 after:bg-[#E8E6E1] after:h-px after:block after:absolute after:right-full after:mr-5 after:top-1/2 before:content-[''] before:w-96 before:bg-[#E8E6E1] before:h-px before:block before:absolute before:left-full before:ml-5 before:top-1/2">
                OR
              </span>
            </div>
          </div>
          <div className="w-full p-2 text-center text-sm text-[#6B6D70]">
            Already have an account?{" "}
            <Link
              className="text-primary font-semibold underline decoration-primary underline-offset-4"
              href="/candidate/login"
            >
              Login
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Signup;
