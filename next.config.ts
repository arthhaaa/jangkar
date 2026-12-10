import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  async rewrites() {
    return {
      fallback: [
        {
          source: "/api/:path*",
          destination: "http://127.0.0.1:8000/api/:path*", // ganti port backend jika beda
        },
      ],
    };
  },
};

export default nextConfig;
