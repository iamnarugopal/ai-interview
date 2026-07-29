import React from "react";
import SideMenu from "./SideMenu";

const AccountLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <>
      <section className="py-5 lg:py-6 bg-gray-50 min-h-[80vh]">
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
