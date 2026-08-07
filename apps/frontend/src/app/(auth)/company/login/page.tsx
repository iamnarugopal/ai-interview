import Login from "@/components/common/forms/Login";
import AuthLayout from "@/components/common/forms/AuthLayout";

const LoginPage = () => {
  return (
    <AuthLayout role="company">
      <Login />
    </AuthLayout>
  );
};

export default LoginPage;
