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
import NavigationButton from "@/components/elements/NavigationButton";
import { MdOutlineColorLens } from "react-icons/md";
import { signOut, useSession } from "next-auth/react";
import HeaderShimmer from "./HeaderShimmer";
import SessionExpiredHeader from "./SessionExpiredHeader";
import { BsBriefcase, BsCameraVideo } from "react-icons/bs";
import { FiEdit3 } from "react-icons/fi";
import { LucideKeyRound } from "lucide-react";
import { PiSignOut } from "react-icons/pi";

const CandidateHeader = () => {
  const { data: session, status } = useSession();
  const logout = () => {
    signOut({
      callbackUrl: "/candidate/login",
    });
    toast.success("Logged out successfully!");
  };

  if (status === "loading") return <HeaderShimmer />;

  if (!session) {
    return <SessionExpiredHeader />;
  }

  return (
    <>
      <header className="shadow-sm relative z-10">
        <div className="container">
          <div className="flex md:gap-16 items-center justify-between">
            <div className="shrink-0 py-3 lg:py-5">
              <NavigationButton
                href={"/candidate/dashboard"}
                className="block relative w-50 h-12 lg:w-63.75 lg:h-15 hover:bg-transparent p-0"
                variant={"ghost"}
              >
                <Image
                  src="/images/logo.svg"
                  fill
                  alt="Logo"
                  priority
                  className="object-contain"
                />
              </NavigationButton>
            </div>
            <div className="shrink-0 py-2 lg:py-5">
              <ul className="flex items-center sm:gap-4">
                <li className="hidden lg:block">
                  <NavigationButton
                    href="/company/jobs"
                    variant={"ghost"}
                    className="text-gray-500 text-base hover:text-primary hover:bg-warning_light"
                  >
                    Jobs
                  </NavigationButton>
                </li>
                <li className="hidden lg:block">
                  <NavigationButton
                    href="/company/video-gallery"
                    variant={"ghost"}
                    className="text-gray-500 text-base hover:text-primary hover:bg-warning_light"
                  >
                    Video Library
                  </NavigationButton>
                </li>
                <li className="hidden lg:block">
                  <NavigationButton
                    href={`/company/account/manage-theme`}
                    variant={"ghost"}
                    className="text-gray-500 text-base hover:text-primary hover:bg-warning_light"
                  >
                    Manage Theme
                  </NavigationButton>
                </li>
                <li className="text-gray-300 hidden lg:block">|</li>
                <li>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant={"ghost"}
                        className="text-gray-400 text-base h-auto p-0 sm:py-2 sm:px-2 flex gap-3 hover:text-primary hover:bg-warning_light"
                      >
                        <span className="shrink-0 relative rounded-full overflow-hidden w-10 h-10">
                          <Image
                            src={
                              session?.user?.profile_picture ||
                              "/images/user.svg"
                            }
                            fill
                            alt="user"
                            className="object-cover"
                            sizes="40px"
                          />
                        </span>
                        <span className="grow hidden sm:inline pr-3">
                          {session?.user?.first_name}
                        </span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end">
                      <DropdownMenuLabel className="py-2 px-3">
                        My Account
                      </DropdownMenuLabel>
                      <DropdownMenuGroup>
                        <DropdownMenuItem
                          className="cursor-pointer py-2 px-3 lg:hidden"
                          asChild
                        >
                          <NavigationButton
                            className="w-full justify-start"
                            variant={"ghost"}
                            href={`/company/account/jobs`}
                          >
                            <BsBriefcase /> Jobs
                          </NavigationButton>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer py-2 px-3 lg:hidden"
                          asChild
                        >
                          <NavigationButton
                            className="w-full justify-start"
                            variant={"ghost"}
                            href="/company/video-gallery"
                          >
                            <BsCameraVideo /> Video Library
                          </NavigationButton>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer py-2 px-3 lg:hidden"
                          asChild
                        >
                          <NavigationButton
                            className="w-full justify-start"
                            variant={"ghost"}
                            href={`/company/account/manage-theme`}
                          >
                            <MdOutlineColorLens /> Manage Theme
                          </NavigationButton>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer py-2 px-3"
                          asChild
                        >
                          <NavigationButton
                            className="w-full justify-start"
                            variant={"ghost"}
                            href="/company/account/edit-profile"
                          >
                            <FiEdit3 /> Edit Profile
                          </NavigationButton>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer py-2 px-3"
                          asChild
                        >
                          <NavigationButton
                            className="w-full justify-start"
                            variant={"ghost"}
                            href="/company/account/change-password"
                          >
                            <LucideKeyRound /> Change Password
                          </NavigationButton>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="cursor-pointer" asChild>
                          <NavigationButton
                            className="w-full justify-start py-2 px-3"
                            variant={"ghost"}
                            type="button"
                            onClick={logout}
                          >
                            <PiSignOut />
                            Logout
                          </NavigationButton>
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
    </>
  );
};

export default CandidateHeader;
