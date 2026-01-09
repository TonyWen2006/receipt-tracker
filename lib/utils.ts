import zh from "./locales/zh";
import en  from "./locales/en";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs)); // 先合并类名，再处理 Tailwind 优先级
}

// 获取当前语言（从 localStorage 读取，默认中文）
export const getCurrentLang = () => {
  // 关键：服务端环境下不调用 localStorage，直接返回默认中文
  if (typeof window === "undefined") {
    return "zh";
  }
  // 仅在客户端环境读取 localStorage
  const lang = localStorage.getItem("lang");
  return lang === "en" ? "en" : "zh";
};


// 获取语言资源
export const getLocale = () => {
  const lang = getCurrentLang();
  return lang === "en" ? en : zh;
};

// 切换语言并保存到 localStorage
export const toggleLang = () => {
  const currentLang = getCurrentLang();
  const newLang = currentLang === "zh" ? "en" : "zh";
  localStorage.setItem("lang", newLang);
  window.location.reload(); // 实时刷新文本
};

// 格式化日期为 YYYY-MM-DD HH:mm
export const formatDateTime = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hour}:${minute}`;
};

// 获取当前日期（默认值用）
export const getDefaultDateTime = (): string => {
  return formatDateTime(new Date());
};

// 验证金额是否有效（正数，保留2位小数）
export const isValidAmount = (amount: string | number): boolean => {
  const num = Number(amount);
  return !isNaN(num) && num > 0 && Number(num.toFixed(2)) === num;
};

// 验证时间格式是否有效
export const isValidDateTime = (time: string): boolean => {
  return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(time);
};