import React from "react";
import ForgotPassword from "@/components/common/forms/ForgotPassword";

const LoginPage = () => {
  return (
    <section className="bg-gray-50 py-10 lg:py-20 min-h-screen items-center flex">
      <div className="container">
        <div className="flex justify-center">
          <div className="w-full sm:w-100">
            <ForgotPassword />
          </div>
        </div>
      </div>
    </section>
  );
};

export default LoginPage;
