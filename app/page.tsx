// app/page.tsx
'use client';

import { useState } from "react";
import UploadReceipt from "./components/UploadReceipt";
import { getLocale } from "@/lib/utils";
import { cn } from "@/lib/utils";

// 定义收据记录类型，与 UploadReceipt 组件返回结果对齐
interface ReceiptRecord {
  merchant: string;        // 商家名称
  time: string;            // 消费时间（YYYY-MM-DD）
  amount: number;          // 消费金额
  category: string;        // 消费类别
  items: {                 // 商品明细
    itemName: string;
    itemPrice: number;
  }[];
}

export default function HomePage() {
  // 存储所有识别成功的收据记录
  const [receiptRecords, setReceiptRecords] = useState<ReceiptRecord[]>([]);
  // 获取国际化文案（自动匹配 zh/en）
  const locale = getLocale();

  /**
   * 接收 UploadReceipt 组件的识别成功回调
   * @param newRecords 新识别的收据记录数组
   */
  const handleRecognizeSuccess = (newRecords: ReceiptRecord[]) => {
    // 追加新记录到列表（可根据需求添加去重逻辑）
    setReceiptRecords(prevRecords => [...prevRecords, ...newRecords]);
    console.log("识别结果已保存：", newRecords);
  };

  return (
    <main className={cn("container mx-auto py-8 px-4 max-w-2xl")}>
      {/* 页面主标题（国际化） */}
      <h1 className="text-3xl font-bold text-center mb-8 text-gray-900">
        {locale.title}
      </h1>

      {/* 核心：收据上传与识别组件 */}
      <section className="mb-12">
        <UploadReceipt onRecognizeSuccess={handleRecognizeSuccess} />
      </section>

      {/* 已识别收据列表（识别成功后展示） */}
      {receiptRecords.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">
            {locale.recordList}
          </h2>
          <div className="border border-gray-200 rounded-lg divide-y divide-gray-200 bg-white">
            {receiptRecords.map((record, index) => (
              <div 
                key={index} 
                className="p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">{locale.merchant}：</span>
                    {record.merchant || locale.unknownMerchant}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">{locale.time}：</span>
                    {record.time || "-"}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">{locale.amount}：</span>
                    {locale.currency}{record.amount?.toFixed(2) || "0.00"}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">{locale.category}：</span>
                    {record.category || "-"}
                  </div>
                </div>

                {/* 商品明细（有数据时展示） */}
                {record.items?.length > 0 && (
                  <div className="mt-3 text-xs text-gray-600">
                    <span className="font-medium">{locale.items}：</span>
                    <ul className="list-disc list-inside mt-1 space-y-1">
                      {record.items.map((item, idx) => (
                        <li key={idx}>
                          {item.itemName || locale.unknownMerchant} - {locale.currency}{item.itemPrice?.toFixed(2) || "0.00"}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 页脚说明 */}
        <footer className="mt-16 text-center text-sm text-gray-500">
          {/* 去掉 locale.footerDesc，直接用默认文本 */}
          <p>本工具仅用于收据识别，数据仅保存在本地，不上传至服务器</p>
          <p className="mt-1">© 2026 {locale.title} (Hong Kong)</p>
        </footer>
    </main>
  );
}