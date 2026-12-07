import type { NextConfig } from "next";

const api = new URL(process.env.API_URL ?? "http://127.0.0.1:8000/api/v1");

const nextConfig: NextConfig = {
  experimental: {
    // Django allows photos up to 5 MB; the default Server Action limit is 1 MB
    serverActions: { bodySizeLimit: "6mb" },
  },
  images: {
    unoptimized: process.env.NODE_ENV !== "production",
    remotePatterns: [
      {
        protocol: api.protocol.replace(":", "") as "http" | "https",
        hostname: api.hostname,
        port: api.port,
        pathname: "/media/**",
      },
    ],
  },
};

export default nextConfig;