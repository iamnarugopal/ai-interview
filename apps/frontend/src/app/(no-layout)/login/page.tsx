import Login from "@/components/common/forms/Login";
import Loader from "@/components/ui/loader";
import { Suspense } from "react";

const LoginPage = () => {
  return (
    <Suspense fallback={<Loader isFull={true} />}>
      <section className="bg-gray-50 py-10 lg:py-20 min-h-screen items-center flex">
        <div className="container">
          <div className="flex justify-center">
            <div className="w-full sm:w-100">
              <Login />
            </div>
          </div>
        </div>
      </section>
    </Suspense>
  );
};

export default LoginPage;
