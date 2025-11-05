import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/command",
        destination: "http://localhost:3000/command", // Node backend
      },
      {
        source: "/ws",
        destination: "http://localhost:3000/ws", // WebSocket proxy
      },
    ];
  },
  reactStrictMode: true,
};

export default nextConfig;

