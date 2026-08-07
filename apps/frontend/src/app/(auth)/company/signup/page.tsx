import Signup from "@/components/common/forms/Signup";
import AuthLayout from "@/components/common/forms/AuthLayout";

const SignupPage = () => {
  return (
    <AuthLayout role="company" wide>
      <Signup />
    </AuthLayout>
  );
};

export default SignupPage;
