// app/layout.tsx（纯服务端组件，仅负责静态结构与元数据）
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
// 导入客户端组件（路径严格匹配文件位置：app/components/LayoutClient.tsx）
import LayoutClient from "./LayoutClient";

const inter = Inter({ subsets: ["latin"] });

// 服务端专属：viewport 配置（Next.js 13+ 规范）
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#000000",
};

// 服务端专属：metadata 配置（SEO 与 PWA 基础信息）
export const metadata: Metadata = {
  title: "AI 收据记账工具（香港版）",
  description: "AI 收据记账工具（香港版）- 极简黑白主题 PWA 应用",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AI 收据记账工具（香港版）",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-HK" suppressHydrationWarning>
      {/* 全局样式：与 Inter 字体绑定，设置基础布局 */}
      <body className={`${inter.className} min-h-screen bg-white text-black pt-16`}>
        {/* 引入客户端组件：处理导航栏、语言切换、PWA 提示等交互逻辑 */}
        <LayoutClient />

        {/* 主内容区：承载页面动态内容（如 UploadReceipt、ReceiptForm 等） */}
        <main className="container mx-auto py-6 px-4 min-h-[calc(100vh-120px)]">
          {children}
        </main>

        {/* 页脚：静态内容，服务端渲染（无需交互） */}
        <footer className="bg-gray-50 border-t border-gray-200 py-4 px-6">
          <div className="container mx-auto text-center text-gray-500 text-sm">
            © 2026 AI Receipt Tracker | 极简黑白主题 | 香港版
          </div>
        </footer>
      </body>
    </html>
  );
}