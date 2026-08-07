import { Suspense } from "react";
import CandidatesPage from "./CandidatesPage";
import Loader from "@/components/ui/loader";

const CandidatesMainPage = () => {
  return (
    <Suspense fallback={<Loader isFull={true} />}>
      <CandidatesPage />
    </Suspense>
  );
};

export default CandidatesMainPage;
