import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: typeof __dirname !== "undefined" ? __dirname : process.cwd(),
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "12mb",
    },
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
      {
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

export default nextConfig;
