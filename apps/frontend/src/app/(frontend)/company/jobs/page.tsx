import { Suspense } from "react";
import JobsPage from "./JobsPage";
import Loader from "@/components/ui/loader";

const JobsMainPage = () => {
  return (
    <Suspense fallback={<Loader isFull={true} />}>
      <JobsPage />
    </Suspense>
  );
};

export default JobsMainPage;
