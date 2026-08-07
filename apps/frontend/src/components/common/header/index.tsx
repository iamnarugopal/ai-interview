"use client";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { toast } from "react-toastify";
import { MdOutlineColorLens } from "react-icons/md";
import { signOut, useSession } from "next-auth/react";
import HeaderShimmer from "./HeaderShimmer";
import SessionExpiredHeader from "./SessionExpiredHeader";
import { BsBriefcase, BsPeople } from "react-icons/bs";
import { FiEdit3 } from "react-icons/fi";
import { LucideKeyRound } from "lucide-react";
import { PiSignOut } from "react-icons/pi";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import Link from "next/link";

const navItems = [
  { href: "/company/jobs", label: "Jobs" },
  { href: "/company/candidates", label: "Candidates" },
  { href: "/company/settings/theme", label: "Manage Theme" },
];

const Header = () => {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  const logout = () => {
    signOut({
      callbackUrl: "/company/login",
    });
    toast.success("Logged out successfully!");
  };

  if (status === "loading") return <HeaderShimmer />;

  if (!session) {
    return <SessionExpiredHeader />;
  }

  return (
    <header className="relative z-20 border-b border-white/8 bg-[#0b1218]/95 backdrop-blur-md">
      <div className="container">
        <div className="flex items-center justify-between md:gap-16">
          <div className="shrink-0 py-3 lg:py-4">
            <Link
              href="/company/dashboard"
              className="relative block h-10 w-40 lg:h-12 lg:w-52"
            >
              <Image
                src="/images/logo-white.svg"
                fill
                alt="Candenix"
                priority
                className="object-contain object-left"
              />
            </Link>
          </div>

          <div className="shrink-0 py-2 lg:py-4">
            <ul className="flex items-center sm:gap-1">
              {navItems.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <li key={item.href} className="hidden lg:block">
                    <Button
                      asChild
                      variant="ghost"
                      className={cn(
                        "h-9 rounded-md px-3 text-sm font-medium tracking-wide transition-colors hover:bg-white/5 hover:text-slate-100",
                        isActive
                          ? "bg-white/5 text-slate-100"
                          : "text-slate-400",
                      )}
                    >
                      <Link href={item.href}>{item.label}</Link>
                    </Button>
                  </li>
                );
              })}

              <li className="mx-2 hidden h-4 w-px bg-white/10 lg:block" />

              <li>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="flex h-auto gap-3 p-0 text-sm text-slate-300 hover:bg-white/5 hover:text-slate-100 sm:px-2 sm:py-1.5"
                    >
                      <span className="relative size-9 shrink-0 overflow-hidden rounded-full ring-1 ring-white/15">
                        <Image
                          src={
                            session?.user?.profile_picture || "/images/user.svg"
                          }
                          fill
                          alt="user"
                          className="object-cover"
                          sizes="36px"
                        />
                      </span>
                      <span className="hidden grow pr-1 sm:inline">
                        {session?.user?.first_name}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="w-56 border-white/10 bg-[#121a22] text-slate-200"
                    align="end"
                  >
                    <DropdownMenuLabel className="px-3 py-2 text-slate-400">
                      My Account
                    </DropdownMenuLabel>
                    <DropdownMenuGroup>
                      <DropdownMenuItem
                        className="cursor-pointer px-3 py-2 focus:bg-white/5 focus:text-slate-100 lg:hidden"
                        asChild
                      >
                        <Link href="/company/jobs">
                          <BsBriefcase /> Jobs
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="cursor-pointer px-3 py-2 focus:bg-white/5 focus:text-slate-100 lg:hidden"
                        asChild
                      >
                        <Link href="/company/candidates">
                          <BsPeople /> Candidates
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="cursor-pointer px-3 py-2 focus:bg-white/5 focus:text-slate-100 lg:hidden"
                        asChild
                      >
                        <Link href="/company/settings/theme">
                          <MdOutlineColorLens /> Manage Theme
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="cursor-pointer px-3 py-2 focus:bg-white/5 focus:text-slate-100"
                        asChild
                      >
                        <Link href="/company/settings/profile">
                          <FiEdit3 /> Edit Profile
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="cursor-pointer px-3 py-2 focus:bg-white/5 focus:text-slate-100"
                        asChild
                      >
                        <Link href="/company/settings/password">
                          <LucideKeyRound /> Change Password
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-white/10" />
                      <DropdownMenuItem
                        className="cursor-pointer px-3 py-2 focus:bg-white/5 focus:text-slate-100"
                        onClick={logout}
                      >
                        <PiSignOut />
                        Logout
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
