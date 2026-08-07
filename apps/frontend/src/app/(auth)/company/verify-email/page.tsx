import { serverApi } from "@/services/api";
import { redirect } from "next/navigation";

interface Props {
  searchParams: Promise<{ token?: string }>;
}

const VerifyEmailPage = async ({ searchParams }: Props) => {
  const { token } = await searchParams;
  if (!token) redirect("/company/login");
  const { success, error } = await serverApi(
    `/auth/verify-email?token=${token}`,
  );
  if (!success) {
    redirect(
      `/company/login?error=${encodeURIComponent(error || "Verification failed")}`,
    );
  }
  redirect("/company/login?verified=true");
};

export default VerifyEmailPage;
