import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config) => {
    // konva 在 Node 端会尝试引入 canvas；客户端不需要
    config.externals = [...(config.externals || []), { canvas: "commonjs canvas" }];
    return config;
  },
};

export default nextConfig;
