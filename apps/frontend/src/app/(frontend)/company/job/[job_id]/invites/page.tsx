import { Suspense } from "react";
import JobInvitePage from "./JobInvitePage";
import Loader from "@/components/ui/loader";

const InvitePage = () => {
  return (
    <Suspense fallback={<Loader isFull={true} />}>
      <JobInvitePage />
    </Suspense>
  );
};

export default InvitePage;
