import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: typeof __dirname !== "undefined" ? __dirname : process.cwd(),
  },
  images: {
    remotePatterns: [
      {
        hostname: "images.unsplash.com",
      },
      {
        hostname: "randomuser.me",
      },
      {
        hostname: "i.pravatar.cc",
      },
      {
        hostname: "api.dicebear.com",
      },
    ],
  },
};

export default nextConfig;
