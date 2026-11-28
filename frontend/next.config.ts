import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow dev access from phone on local network or HTTPS tunnels
  allowedDevOrigins: [
    "192.168.*",
    "10.*",
    "172.16.*",
    "*.ngrok-free.app",
    "*.ngrok.io",
    "*.trycloudflare.com",
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
