"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const SideMenu = () => {
  const pathname = usePathname();
  const links = [
    { href: "/company/settings/theme", label: "Manage Theme" },
    { href: "/company/settings/profile", label: "Edit Profile" },
    { href: "/company/settings/password", label: "Change Password" },
  ];

  return (
    <div className="flex gap-2 md:flex-col">
      {links.map((link) => {
        const isActive = pathname.includes(link.href);
        return (
          <Button
            key={link.href}
            className={cn(
              "h-auto w-full justify-start px-4 py-3 text-sm font-medium",
              isActive
                ? "bg-white/8 text-slate-100 hover:bg-white/10"
                : "text-slate-400 hover:bg-white/5 hover:text-slate-200",
            )}
            variant="ghost"
            asChild
          >
            <Link href={link.href}>{link.label}</Link>
          </Button>
        );
      })}
    </div>
  );
};

export default SideMenu;
