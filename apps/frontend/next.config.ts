import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  distDir: "build",
  reactStrictMode: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    return [
      // Company auth
      { source: "/login", destination: "/company/login", permanent: true },
      { source: "/signup", destination: "/company/signup", permanent: true },
      {
        source: "/forgot-password",
        destination: "/company/forgot-password",
        permanent: true,
      },
      {
        source: "/reset-password",
        destination: "/company/reset-password",
        permanent: true,
      },
      {
        source: "/verify-email",
        destination: "/company/verify-email",
        permanent: true,
      },

      // Company resources
      {
        source: "/company/job/:job_id/interview/:interview_id",
        destination: "/company/jobs/:job_id/interviews/:interview_id",
        permanent: true,
      },
      {
        source: "/company/job/:job_id/:path*",
        destination: "/company/jobs/:job_id/:path*",
        permanent: true,
      },
      {
        source: "/company/account/edit-profile",
        destination: "/company/settings/profile",
        permanent: true,
      },
      {
        source: "/company/account/change-password",
        destination: "/company/settings/password",
        permanent: true,
      },
      {
        source: "/company/account/manage-theme",
        destination: "/company/settings/theme",
        permanent: true,
      },
      {
        source: "/company/video-gallery",
        destination: "/company/videos",
        permanent: true,
      },

      // Candidate interviews
      {
        source: "/candidate/interview/:path*",
        destination: "/candidate/interviews/:path*",
        permanent: true,
      },

      // Public
      {
        source: "/terms-and-conditions",
        destination: "/terms",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
