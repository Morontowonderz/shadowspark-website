import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Railway's Dockerfile copies .next/standalone and starts node server.js.
  output: "standalone",
  allowedDevOrigins: ["10.140.170.127", "localhost:3000"],
  typescript: {
    ignoreBuildErrors: false,
  },
  serverExternalPackages: ["undici", "bullmq", "ioredis"],
  async redirects() {
    // /services was linked from older pages and returned 404; products is its successor.
    return [{ source: "/services", destination: "/products", permanent: false }];
  },
};

export default nextConfig;
