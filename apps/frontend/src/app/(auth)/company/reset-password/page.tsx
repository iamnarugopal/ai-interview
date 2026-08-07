import ResetPassword from "@/components/common/forms/ResetPassword";
import AuthLayout from "@/components/common/forms/AuthLayout";
import { redirect } from "next/navigation";

interface Props {
  searchParams: Promise<{ token?: string }>;
}

const ResetPasswordPage = async ({ searchParams }: Props) => {
  const { token } = await searchParams;
  if (!token) redirect("/company/login");

  return (
    <AuthLayout role="company">
      <ResetPassword token={token} />
    </AuthLayout>
  );
};

export default ResetPasswordPage;
