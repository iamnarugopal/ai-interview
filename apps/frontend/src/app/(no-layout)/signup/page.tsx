import Signup from "@/components/common/forms/Signup";

const SignupPage = () => {
  return (
    <section className="bg-gray-50 py-5 lg:py-10 min-h-screen items-center flex">
      <div className="container">
        <div className="flex justify-center">
          <div className="w-full md:w-150">
            <Signup />
          </div>
        </div>
      </div>
    </section>
  );
};

export default SignupPage;
