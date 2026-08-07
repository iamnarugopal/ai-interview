"use client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm, SubmitHandler, Controller } from "react-hook-form";
import { toast } from "react-toastify";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { signIn } from "next-auth/react";
import { useResendVerificationMutation } from "@/services/company";

interface FormInputs {
  email: string;
  password: string;
  isRemember?: boolean;
  captcha: string;
}

const Login = () => {
  const { executeRecaptcha } = useGoogleReCaptcha();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<FormInputs>({
    defaultValues: {
      isRemember: false,
    },
  });
  const [resendVerification, { isLoading: isResendLoading, error }] =
    useResendVerificationMutation();
  const [isLoading, setIsLoading] = useState(false);
  const [isEmailVerifyPending, setIsEmailVerifyPending] =
    useState<boolean>(false);

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    setIsLoading(true);
    try {
      if (!executeRecaptcha) {
        toast.error("reCAPTCHA not ready, please try again");
        return;
      }
      const recaptcha_token = await executeRecaptcha("login");
      const res = await signIn("credentials", {
        email: data?.email,
        password: data.password,
        recaptcha_token,
        remember: data?.isRemember,
        redirect: false,
        role: "company",
      });
      if (res?.error) {
        const errorMessage = res.error || "Something went wrong!";
        throw new Error(errorMessage);
      }
      toast.success("Loggedin Successfully!");
      router.push("/company/dashboard");
      setIsEmailVerifyPending(false);
    } catch (err: any) {
      console.log("err?.message", err?.message);
      const errorMessage =
        err?.data?.message || err?.message || "Something went wrong!";
      setIsEmailVerifyPending(err?.message?.includes("Email not verified"));
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerificationEmail = async () => {
    try {
      const body = {
        email: watch("email"),
      };
      const res = await resendVerification(body).unwrap();
      toast.success(res?.message);
    } catch (err: any) {
      console.log(err);
      toast.error(err?.data?.message || "Something went wrong!");
    }
  };

  useEffect(() => {
    const verified = searchParams.get("verified");
    const error = searchParams.get("error");

    if (verified) {
      toast.success("Email verified! You can now log in.");
    }

    if (error) {
      toast.error(decodeURIComponent(error));
    }
    if (verified || error) {
      router.replace(pathname);
    }
  }, [searchParams, pathname, router]);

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
        <h6>Company Login</h6>
      </div>

      {isEmailVerifyPending && (
        <div className="bg-red-600/10 p-4 rounded-md mb-3">
          <p className="text-xs mb-2">
            To access your account you need to verify your email address:
          </p>
          <Button
            type="button"
            variant={"destructive"}
            size={"sm"}
            className="text-sm w-auto inline"
            onClick={handleResendVerificationEmail}
            disabled={isResendLoading}
          >
            {isResendLoading ? "Resending..." : "Resend Verification Email"}
          </Button>
        </div>
      )}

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
          <div>
            <Label>Password</Label>
            <Input
              type="password"
              placeholder="Password"
              {...register("password", {
                required: "Password is required",
              })}
            />
            {errors.password && typeof errors.password.message === "string" && (
              <div className="form-error">{errors.password.message}</div>
            )}
          </div>
          <div className="flex justify-between">
            <div className="flex items-center space-x-2">
              <Controller
                control={control}
                name="isRemember"
                render={({ field }) => (
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    id="rememberme"
                  />
                )}
              />
              <label
                htmlFor="rememberme"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Remember Me
              </label>
            </div>
            <div>
              <Link className="text-primary" href="/company/forgot-password">
                Forgot Password?
              </Link>
            </div>
          </div>
          <div className="text-center">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? "Logging..." : "Login"}
            </Button>
          </div>
          <div className="relative text-center overflow-hidden">
            <span className="relative after:content-[''] after:w-96 after:bg-gray-200 after:h-px after:block after:absolute after:right-full after:mr-5 after:top-1/2  before:content-[''] before:w-96 before:bg-gray-200 before:h-px before:block before:absolute before:left-full before:ml-5 before:top-1/2">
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

export default Login;
