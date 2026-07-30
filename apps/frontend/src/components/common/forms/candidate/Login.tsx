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
import { useCandidateResendVerificationMutation } from "@/services/candidate";

interface FormInputs {
  email: string;
  password: string;
  isRemember?: boolean;
  captcha: string;
}

function LiveTimecode() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return (
    <span className="font-mono text-xs tracking-widest text-white/50">
      00:{mm}:{ss}
    </span>
  );
}

function FocusFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute -top-1 -left-1 h-3 w-3 border-t-2 border-l-2 border-[#E8432E] opacity-0 transition-opacity duration-150 peer-focus-within:opacity-100" />
      <span className="pointer-events-none absolute -top-1 -right-1 h-3 w-3 border-t-2 border-r-2 border-[#E8432E] opacity-0 transition-opacity duration-150 peer-focus-within:opacity-100" />
      <span className="pointer-events-none absolute -bottom-1 -left-1 h-3 w-3 border-b-2 border-l-2 border-[#E8432E] opacity-0 transition-opacity duration-150 peer-focus-within:opacity-100" />
      <span className="pointer-events-none absolute -bottom-1 -right-1 h-3 w-3 border-b-2 border-r-2 border-[#E8432E] opacity-0 transition-opacity duration-150 peer-focus-within:opacity-100" />
      <div className="peer">{children}</div>
    </div>
  );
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
  const [resendVerification, { isLoading: isResendLoading, error }] =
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
          CANDIDATE PORTAL
        </span>
        <h2 className="font-display text-2xl text-[#0B0C0E] mt-1 uppercase">
          Welcome Back
        </h2>
      </div>

      {isEmailVerifyPending && (
        <div className="border border-amber-300 bg-amber-50 p-4 mb-6">
          <p className="text-xs text-amber-900 mb-2">
            To access your account you need to verify your email address:
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-amber-400 text-amber-900 hover:bg-amber-100"
            onClick={handleResendVerificationEmail}
            disabled={isResendLoading}
          >
            {isResendLoading ? "Resending..." : "Resend Verification Email"}
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-6">
          <div>
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              EMAIL
            </Label>
            <FocusFrame>
              <Input
                type="email"
                placeholder="you@example.com"
                className="border-0 border-b-2 border-[#E8E6E1] rounded-none px-0 focus-visible:ring-0 focus-visible:border-[#0B0C0E] bg-transparent"
                {...register("email", {
                  required: "Email is required",
                })}
              />
            </FocusFrame>
            {errors.email && typeof errors.email.message === "string" && (
              <div className="form-error text-xs text-[#E8432E] mt-1.5">
                {errors.email.message}
              </div>
            )}
          </div>

          <div>
            <Label className="font-mono text-[11px] tracking-widest text-[#6B6D70] mb-1.5 block uppercase">
              PASSWORD
            </Label>
            <FocusFrame>
              <Input
                type="password"
                placeholder="••••••••"
                className="border-0 border-b-2 border-[#E8E6E1] rounded-none px-0 focus-visible:ring-0 focus-visible:border-[#0B0C0E] bg-transparent"
                {...register("password", {
                  required: "Password is required",
                })}
              />
            </FocusFrame>
            {errors.password && typeof errors.password.message === "string" && (
              <div className="form-error text-xs text-[#E8432E] mt-1.5">
                {errors.password.message}
              </div>
            )}
          </div>

          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <Controller
                control={control}
                name="isRemember"
                render={({ field }) => (
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    id="rememberme"
                    className="rounded-none "
                  />
                )}
              />
              <label
                htmlFor="rememberme"
                className="text-sm text-[#6B6D70] font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Remember Me
              </label>
            </div>
            <div>
              <Link
                className="text-sm text-primary"
                href="/candidate/forgot-password"
              >
                Forgot Password?
              </Link>
            </div>
          </div>

          <div className="text-center">
            <Button
              type="submit"
              size="lg"
              disabled={isLoading}
              className="w-full rounded-none text-xs tracking-widest uppercase"
            >
              {isLoading ? "SIGNING IN…" : "LOGIN"}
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

export default CandidateLogin;
