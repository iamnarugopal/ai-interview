import CandidateLayout from "@/components/common/forms/candidate/CandidateLayout";
import ResetPassword from "@/components/common/forms/candidate/ResetPassword";
import { redirect } from "next/navigation";

interface Props {
  searchParams: Promise<{ token?: string }>;
}

const LoginPage = async ({ searchParams }: Props) => {
  const { token } = await searchParams;
  if (!token) redirect("/candidate/login");

  return (
    <CandidateLayout>
      <ResetPassword token={token} />
    </CandidateLayout>
  );
};

export default LoginPage;
