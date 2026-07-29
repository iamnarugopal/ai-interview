import type { Metadata } from "next";
import { Montserrat, Outfit } from "next/font/google";
import { ToastContainer } from "react-toastify";
import Providers from "@/store/provider";
import "react-toastify/dist/ReactToastify.css";
import "@/styles/globals.css";
import { cn } from "@/lib/utils";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-sans" });

const websiteUrl =
  process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  title: "TalentCam | Intelligent Hiring Starts Here",
  description: "TalentCam | Intelligent Hiring Starts Here",
  metadataBase: new URL(websiteUrl),
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "TalentCam",
  },
  twitter: {
    site: "@TalentCam",
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", outfit.variable)}>
      <body className={`antialiased`}>
        <Providers>
          {children}
          <ToastContainer closeOnClick />
        </Providers>
      </body>
    </html>
  );
}
