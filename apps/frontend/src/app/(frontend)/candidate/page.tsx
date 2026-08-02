import { authOptions } from "@/lib/auth";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

const CandidatePage = async () => {
  const session = await getServerSession(authOptions);

  if (session) {
    redirect("/candidate/dashboard");
  }

  redirect("/candidate/login");
};

export default CandidatePage;
