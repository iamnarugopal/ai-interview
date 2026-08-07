import AuthLayout from "@/components/common/forms/AuthLayout";
import type { ReactNode } from "react";

const CandidateLayout = ({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) => {
  return (
    <AuthLayout role="candidate" wide={wide}>
      {children}
    </AuthLayout>
  );
};

export default CandidateLayout;
