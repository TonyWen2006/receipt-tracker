// app/components/UploadReceipt.tsx
'use client';

import { useState } from "react";
import { cn } from "@/lib/utils";
import { getLocale } from "@/lib/utils";

// 定义组件接收的Props类型（仅保留核心回调）
interface UploadReceiptProps {
  onRecognizeSuccess: (records: any[]) => void;
}

export default function UploadReceipt({ onRecognizeSuccess }: UploadReceiptProps) {
  // 状态管理：图片Base64、识别加载中、识别结果
  const [image, setImage] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  // 获取国际化文案（严格匹配en.ts/zh.ts结构）
  const locale = getLocale();

  /**
   * 处理图片选择：转为Base64 + 校验格式/大小
   * 文案对应：error.imageFormat（格式错误）、error.imageSize（大小超限）
   */
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. 校验图片格式（仅允许JPG/PNG/GIF）
    const validFormats = ["image/jpeg", "image/png", "image/gif"];
    if (!validFormats.includes(file.type)) {
      alert(locale.error.imageFormat); // 替换硬编码 → 使用locale错误文案
      return;
    }

    // 2. 校验图片大小（不超过2MB）
    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize) {
      alert(locale.error.imageSize); // 替换硬编码 → 使用locale错误文案
      return;
    }

    // 3. 转为Base64格式（用于AI识别）
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Str = event.target?.result as string;
      setImage(base64Str);
      setResult(null); // 选择新图片时清空之前的识别结果
    };
    reader.readAsDataURL(file);
  };

  /**
   * 调用AI识别接口：传递Base64图片 + 接收结果
   * 文案对应：success.recognize（识别成功）、error.recognize（识别失败）、loading（加载中）
   */
  const handleRecognize = async () => {
    if (!image) {
      alert(locale.selectImage); // 核心修正：替换硬编码"请先选择图片" → 使用locale变量
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/recognize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: image,
          // 识别提示词（明确需要提取的收据字段，匹配业务需求）
          prompt: "识别收据信息并返回JSON：商家(merchant)、时间(time,格式YYYY-MM-DD)、金额(amount,数字)、类别(category)、商品明细(items,数组，含itemName和itemPrice)"
        }),
      });

      // 处理HTTP状态码错误（如500、404）
      if (!response.ok) {
        throw new Error(`HTTP错误：${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setResult(data.data);
        // 触发父组件回调，传递识别结果（包装为数组，兼容批量处理）
        onRecognizeSuccess([data.data]);
        // 成功提示：替换{count}占位符（当前仅支持单条识别）
        alert(locale.success.recognize.replace("{count}", "1"));
      } else {
        // 识别失败：替换{message}占位符（显示后端返回的错误信息）
        alert(locale.error.recognize.replace("{message}", data.error || locale.error.recognize.replace("{message}", "未知错误")));
      }
    } catch (error) {
      // 网络错误：替换{message}占位符（显示异常信息）
      const errorMsg = (error as Error).message;
      alert(locale.error.recognize.replace("{message}", errorMsg));
    } finally {
      setLoading(false); // 无论成功/失败，结束加载状态
    }
  };

  return (
    <div className={cn("space-y-6 p-6 border border-gray-200 rounded-lg bg-white")}>
      {/* 标题：对应uploadTitle文案（"上传/拍摄收据"或"Upload/Scan Receipt"） */}
      <h3 className="text-xl font-bold text-gray-900">{locale.uploadTitle}</h3>

      {/* 1. 图片选择区域 */}
      <div className="space-y-2">
        <input
          type="file"
          accept="image/jpeg,image/png,image/gif" // 仅允许有效格式
          onChange={handleImageChange}
          className={cn(
            "w-full px-4 py-3 border border-gray-300 rounded-md",
            "focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
          )}
        />
        <p className="text-sm text-gray-500">
          {locale.selectImage}（支持JPG/PNG/GIF，最大2MB）
        </p>
      </div>

      {/* 2. 图片预览区域（选择图片后显示） */}
      {image && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">{locale.imagePreview}</h4>
          <img
            src={image}
            alt={locale.imagePreview} // 替换硬编码alt → 使用locale变量
            className={cn("max-w-xs rounded-md border border-gray-200")}
            loading="lazy"
          />
          {/* 预览提示：对应imageHint文案（"识别后图片不会保存..."） */}
          <p className="text-xs text-gray-500">{locale.imageHint}</p>
        </div>
      )}

      {/* 3. 识别按钮（禁用条件：加载中/未选图片） */}
      <button
        onClick={handleRecognize}
        disabled={loading || !image}
        className={cn(
          "w-full py-3 px-4 rounded-md bg-black text-white font-medium transition-colors",
          "hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black",
          (loading || !image) && "opacity-70 cursor-not-allowed bg-gray-600 hover:bg-gray-600"
        )}
      >
        {loading ? locale.loading : locale.recognizeBtn}
      </button>

      {/* 4. 识别结果区域（识别成功后显示） */}
      {result && (
        <div className="mt-6 space-y-3 p-4 border border-gray-200 rounded-md bg-gray-50">
          <h4 className="text-sm font-medium text-gray-900">{"识别结果"}</h4> {/* 如需国际化可新增变量，如 resultTitle: "识别结果"/"Recognition Result" */}
          <pre className="text-xs text-gray-800 whitespace-pre-wrap break-all">
            {JSON.stringify(result, null, 2)}
          </pre>
          <p className="text-xs text-gray-500">
            {"提示：可编辑识别结果后保存"} {/* 如需国际化可新增变量，如 editHint: "提示：可编辑识别结果后保存"/"Tip: Edit the recognition result before saving" */}
          </p>
        </div>
      )}
    </div>
  );
}