// app/components/LayoutClient.tsx（标记 'use client'）
'use client';
import React, { useState, useEffect } from "react";
import LanguageSwitcher from "./components/LanguageSwitcher";
import zh from "@/lib/locales/zh";
import en from "@/lib/locales/en";

// 声明 PWA 事件类型（解决 TypeScript 识别问题）
declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
  interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  }
}

export default function LayoutClient() {
  // 客户端状态管理
  const [currentLang, setCurrentLang] = useState("zh");
  const [pageTitle, setPageTitle] = useState(zh.title);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);

  // 客户端交互逻辑（仅在浏览器执行）
  useEffect(() => {
    // 初始化多语言
    const savedLang = localStorage.getItem("lang") || "zh";
    setCurrentLang(savedLang);
    setPageTitle(savedLang === "en" ? en.title : zh.title);
    document.documentElement.lang = savedLang === "en" ? "en-HK" : "zh-HK";
    document.title = savedLang === "en" ? en.title : zh.title;

    // 监听语言切换
    const handleLangChange = (e: StorageEvent) => {
      if (e.key === "lang") {
        const newLang = e.newValue || "zh";
        setCurrentLang(newLang);
        setPageTitle(newLang === "en" ? en.title : zh.title);
        document.documentElement.lang = newLang === "en" ? "en-HK" : "zh-HK";
        document.title = newLang === "en" ? en.title : zh.title;
      }
    };
    window.addEventListener("storage", handleLangChange);

    // PWA 安装提示
    const handleBeforeInstallPrompt = (e: BeforeInstallPromptEvent) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!localStorage.getItem("pwaInstallPromptClosed")) {
        setShowInstallPrompt(true);
      }
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // 禁用路由预取
    const disableLinkPrefetch = () => {
      const links = document.querySelectorAll("a");
      links.forEach(link => {
        link.setAttribute("data-prefetch", "false");
        link.addEventListener("click", (e) => {
          const href = link.getAttribute("href");
          if (href && !href.startsWith("http")) {
            e.preventDefault();
            window.location.href = href;
          }
        });
      });
    };
    document.readyState === "complete" ? disableLinkPrefetch() : document.addEventListener("DOMContentLoaded", disableLinkPrefetch);

    // 清理副作用
    return () => {
      window.removeEventListener("storage", handleLangChange);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      document.removeEventListener("DOMContentLoaded", disableLinkPrefetch);
    };
  }, []);

  // 处理 PWA 安装
  const handlePwaInstall = async () => {
    if (deferredPrompt) {
      const { outcome } = await deferredPrompt.prompt();
      outcome === "accepted" && (setShowInstallPrompt(false), setDeferredPrompt(null));
    }
  };

  // 关闭 PWA 提示
  const handleClosePwaPrompt = () => {
    setShowInstallPrompt(false);
    localStorage.setItem("pwaInstallPromptClosed", "true");
  };

  return (
    <>
      {/* 导航栏（客户端渲染） */}
      <header className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 py-4 px-6 z-40">
        <div className="container mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold">{pageTitle}</h1>
          <LanguageSwitcher />
        </div>
      </header>

      {/* PWA 安装提示（客户端渲染） */}
      {showInstallPrompt && (
        <div className="fixed bottom-4 right-4 bg-white border border-gray-200 p-4 rounded shadow-lg z-50">
          <p className="mb-2 font-medium">
            {pageTitle} - {currentLang === "en" ? "Install to device" : "安装到设备"}
          </p>
          <button onClick={handlePwaInstall} className="mt-2 bg-black text-white px-4 py-2 rounded mr-2">
            {currentLang === "en" ? "Install" : "安装"}
          </button>
          <button onClick={handleClosePwaPrompt} className="mt-2 border border-gray-300 px-4 py-2 rounded">
            {currentLang === "en" ? "Close" : "关闭"}
          </button>
        </div>
      )}
    </>
  );
}