import React from "react";

interface LayoutProps {
  children: React.ReactNode;
}

const InterviewLayout = ({ children }: LayoutProps) => {
  return (
    <div className="dark min-h-svh bg-[#0b1218] text-foreground">
      {children}
      <div id="portal-root" />
    </div>
  );
};

export default InterviewLayout;
