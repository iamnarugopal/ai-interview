import AuthCheckProvider from "@/components/common/AuthCheckProvider";
import Footer from "@/components/common/footer";
import Header from "@/components/common/header/CandidateHeader";
import React from "react";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = async ({ children }) => {
  return (
    <AuthCheckProvider>
      <div className="dark flex min-h-svh flex-col bg-[#0b1218] text-foreground">
        <Header />
        <main className="flex flex-1 flex-col">{children}</main>
        <Footer />
        <div id="portal-root" />
      </div>
    </AuthCheckProvider>
  );
};

export default Layout;
