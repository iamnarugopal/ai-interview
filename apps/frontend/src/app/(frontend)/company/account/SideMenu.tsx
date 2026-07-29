"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";

const SideMenu = () => {
  const pathname = usePathname();
  const links = [
    { href: "/company/account/manage-theme", label: "Manage Theme" },
    { href: "/company/account/edit-profile", label: "Edit Profile" },
    { href: "/company/account/change-password", label: "Change Password" },
  ];

  return (
    <>
      <div className="flex gap-2 md:flex-col">
        {links.map((link, index) => (
          <Button
            key={index}
            className="h-auto py-3 px-5 w-full justify-start text-base font-semibold"
            variant={pathname.includes(link?.href) ? "default" : "ghost"}
            asChild
          >
            <Link href={link?.href}>{link?.label}</Link>
          </Button>
        ))}
      </div>
    </>
  );
};

export default SideMenu;
