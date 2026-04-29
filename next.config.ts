import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    esmExternals: 'loose',
  },
  transpilePackages: ['chromadb'],
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      \"fs\": false,
      \"path\": false,
    };
    return config;
  },
  // Fix PDF.js private fields
  typescript: {
    tsconfigPath: './tsconfig.json',
  },
};

export default nextConfig;
