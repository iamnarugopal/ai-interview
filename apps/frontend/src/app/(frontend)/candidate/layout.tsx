import AuthCheckProvider from "@/components/common/AuthCheckProvider";
import Footer from "@/components/common/footer";
import Header from "@/components/common/header/CandidateHeader";
import React from "react";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = async ({ children }) => {
  return (
    <>
      <AuthCheckProvider>
        <Header />
        {children}
        <Footer />
        <div id="portal-root" />
      </AuthCheckProvider>
    </>
  );
};

export default Layout;
