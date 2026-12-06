import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["10.13.155.187"],
  serverExternalPackages: ["pdf-parse", "mammoth"],
};

export default nextConfig;