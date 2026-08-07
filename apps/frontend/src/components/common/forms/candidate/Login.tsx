"use client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm, SubmitHandler, Controller } from "react-hook-form";
import { toast } from "react-toastify";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { signIn } from "next-auth/react";
import { useCandidateResendVerificationMutation } from "@/services/candidate";

interface FormInputs {
  email: string;
  password: string;
  isRemember?: boolean;
  captcha: string;
}

const CandidateLogin = () => {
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
  const [resendVerification, { isLoading: isResendLoading }] =
    useCandidateResendVerificationMutation();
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
      const recaptcha_token = await executeRecaptcha("candidate_login");
      const res = await signIn("credentials", {
        email: data?.email,
        password: data.password,
        recaptcha_token,
        remember: data?.isRemember,
        redirect: false,
        role: "candidate",
      });
      if (res?.error) {
        const errorMessage = res.error || "Something went wrong!";
        throw new Error(errorMessage);
      }
      toast.success("Loggedin Successfully!");
      router.push("/candidate/dashboard");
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
    <div>
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          Candidate
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-[1.75rem]">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in to view invitations and complete interviews.
        </p>
      </div>

      {isEmailVerifyPending && (
        <div className="mb-6 rounded-md border border-amber-300/60 bg-amber-50 p-4">
          <p className="mb-2 text-xs text-amber-950">
            To access your account you need to verify your email address:
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-amber-400 text-amber-950 hover:bg-amber-100"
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

          <div>
            <Label className="mb-1.5 block">Password</Label>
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

          <div className="flex items-center justify-between gap-3">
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
                className="text-sm leading-none font-medium text-muted-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Remember me
              </label>
            </div>
            <Link
              className="text-sm font-medium text-primary hover:underline"
              href="/candidate/forgot-password"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading ? "Signing in..." : "Sign in"}
          </Button>

          <div className="relative overflow-hidden text-center text-sm text-muted-foreground">
            <span className="relative after:absolute after:top-1/2 after:right-full after:mr-5 after:block after:h-px after:w-96 after:bg-border after:content-[''] before:absolute before:top-1/2 before:left-full before:ml-5 before:block before:h-px before:w-96 before:bg-border before:content-['']">
              or
            </span>
          </div>

          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              className="font-semibold text-primary hover:underline"
              href="/candidate/signup"
            >
              Sign up
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
};

export default CandidateLogin;
