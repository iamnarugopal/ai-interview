import ResetPassword from "@/components/common/forms/ResetPassword";
import { redirect } from "next/navigation";

interface Props {
  searchParams: Promise<{ token?: string }>;
}

const LoginPage = async ({ searchParams }: Props) => {
  const { token } = await searchParams;
  if (!token) redirect("/company/login");

  return (
    <section className="bg-gray-50 py-10 lg:py-20 min-h-screen items-center flex">
      <div className="container">
        <div className="flex justify-center">
          <div className="w-full sm:w-100">
            <ResetPassword token={token} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default LoginPage;
