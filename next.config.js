/** @type {import('next').NextConfig} */
const nextConfig = {
  // 基础配置（Next.js 14+ 最佳实践）
  reactStrictMode: true,
  swcMinify: true,
  output: "standalone", // 适配 PWA 生产部署
  experimental: {
    serverActions: true, // 支持 Firebase 服务端交互
    turbopack: false, // 关闭实验性 Turbopack 避免冲突
  },

  // 图片处理配置（修复 remotePatterns 错误）
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "p9-flow-imagex-sign.byteimg.com",
      },
      {
        protocol: "https",
        hostname: "p3-flow-imagex-sign.byteimg.com",
      },
      // Firebase 存储桶域名（适配收据图片存储）
      {
        protocol: "https",
        hostname: "ai-receipt-tracker-pwa.firebasestorage.app",
      },
    ],
    unoptimized: true, // 禁用图片优化，适配 PWA 离线使用
  },

  // PWA 相关头部配置
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" },
        { key: "Access-Control-Allow-Origin", value: "*" }, // 适配通义千问 API 跨域
      ],
    },
  ],

  // Turbopack 配置（仅保留支持的选项）
  turbopack: {
    devServer: {
      port: 3000,
    },
  },

  // 环境变量配置（完全匹配你的 .env.local）
  env: {
    // 通义千问 API 配置（后端使用，无需 NEXT_PUBLIC 前缀）
    DASHSCOPE_API_KEY: process.env.DASHSCOPE_API_KEY,
    DASHSCOPE_BASE_URL: process.env.DASHSCOPE_BASE_URL,

    // Firebase 前端配置（匹配你的 .env.local 所有字段）
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  },
};

module.exports = nextConfig;