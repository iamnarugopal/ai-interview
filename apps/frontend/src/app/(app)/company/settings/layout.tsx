import React from "react";
import SideMenu from "./SideMenu";

const AccountLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <>
      <section className="flex min-h-full flex-1 flex-col py-5 lg:py-6">
        <div className="container">
          <div className="flex gap-5 md:gap-10 flex-col md:flex-row">
            <div className="shrink-0 md:w-50 lg:w-62.5 overflow-auto">
              <SideMenu />
            </div>
            <div className="grow">{children}</div>
          </div>
        </div>
      </section>
    </>
  );
};

export default AccountLayout;
