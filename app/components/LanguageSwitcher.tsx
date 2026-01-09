// app/components/LanguageSwitcher.tsx
'use client'; // 必须添加：标记为客户端组件，避免服务端 localStorage 报错

import { getCurrentLang, toggleLang } from "@/lib/utils";
import { cn } from "@/lib/utils"; // 验证 cn 函数可正常导入

export default function LanguageSwitcher() {
  const currentLang = getCurrentLang();

  return (
    <button
      onClick={toggleLang}
      className={cn(
        "px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 transition-colors",
        "bg-white text-black font-medium"
      )}
    >
      {currentLang === "zh" ? "切换为英文" : "Switch to Chinese"}
    </button>
  );
}