import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the frontend to communicate with the FastAPI backend
  async rewrites() {
    return [
      {
        source: "/api-proxy/:path*",
        destination: `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}/:path*`,
      },
    ];
  },
  // Enable React strict mode for better dev-time warnings
  reactStrictMode: true,
};

export default nextConfig;
