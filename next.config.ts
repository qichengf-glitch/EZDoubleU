import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  webpack: (config, { dev }) => {
    // Avoid missing chunk / pack.gz ENOENT errors when .next is rebuilt during dev.
    if (dev) {
      config.cache = false;
    }

    return config;
  },
};

export default nextConfig;
