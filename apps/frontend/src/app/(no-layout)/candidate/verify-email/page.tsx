import { serverApi } from "@/services/api";
import { redirect } from "next/navigation";

interface Props {
  searchParams: Promise<{ token?: string }>;
}

const VerifyEmailPage = async ({ searchParams }: Props) => {
  const { token } = await searchParams;
  if (!token) redirect("/candidate/login");
  const { success, error } = await serverApi(
    `/candidate/verify-email?token=${token}`,
  );
  if (!success) {
    redirect(
      `/candidate/login?error=${encodeURIComponent(error || "Verification failed")}`,
    );
  }
  redirect("/candidate/login?verified=true");
};

export default VerifyEmailPage;
