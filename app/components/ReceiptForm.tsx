"use client";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ReceiptItem, ReceiptRecord, saveMultipleReceipts, saveSingleReceipt, updateReceiptRecord } from "@/lib/firebase-utils";
import { getDefaultDateTime, getLocale, isValidAmount, isValidDateTime } from "@/lib/utils";


interface ReceiptFormProps {
  initialRecords?: Omit<ReceiptRecord, "id" | "createdAt">[];
  editRecord?: ReceiptRecord;
  onSuccess: () => void;
}

export default function ReceiptForm({ initialRecords, editRecord, onSuccess }: ReceiptFormProps) {
  const locale = getLocale();
  const [records, setRecords] = useState<Omit<ReceiptRecord, "id" | "createdAt">[]>(
    initialRecords || (editRecord ? [{ ...editRecord }] : [{
      merchant: locale.unknownMerchant,
      time: getDefaultDateTime(),
      totalAmount: 0,
      category: locale.categories[5],
      items: [],
    }])
  );


  // --- 1. 补充：删除商品明细的函数 ---
  const deleteItem = (recordIndex: number, itemIndex: number) => {
    const newRecords = [...records];
    newRecords[recordIndex].items.splice(itemIndex, 1); // 从items数组中删除指定项
    setRecords(newRecords);
  };


  // 2. 更新记录字段（泛型约束类型）
  const updateRecordField = <T extends keyof Omit<ReceiptRecord, "id" | "createdAt" | "items">>(
    recordIndex: number,
    field: T,
    value: ReceiptRecord[T]
  ) => {
    const newRecords = [...records];
    newRecords[recordIndex][field] = value;
    setRecords(newRecords);
  };


  // 3. 更新商品明细（泛型约束类型）
  const updateItemField = <T extends keyof ReceiptItem>(
    recordIndex: number,
    itemIndex: number,
    field: T,
    value: ReceiptItem[T]
  ) => {
    const newRecords = [...records];
    newRecords[recordIndex].items[itemIndex][field] = value;
    setRecords(newRecords);
  };


  // --- 4. 补充：表单提交的handleSubmit函数 ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 验证所有记录的合法性
    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      // 验证商家名称
      if (!record.merchant.trim()) {
        alert(`${locale.error.required.replace("{field}", locale.merchant)}（第 ${i + 1} 条）`);
        return;
      }
      // 验证时间格式
      if (!isValidDateTime(record.time)) {
        alert(`${locale.error.timeFormat}（第 ${i + 1} 条）`);
        return;
      }
      // 验证金额（修正：用error.required统一提示）
      if (!isValidAmount(record.totalAmount)) {
        alert(`${locale.error.required.replace("{field}", locale.amount)}（第 ${i + 1} 条）`);
        return;
      }
      // 验证商品明细
      for (let j = 0; j < record.items.length; j++) {
        const item = record.items[j];
        if (!item.name.trim()) {
          alert(`${locale.error.required.replace("{field}", locale.itemName)}（第 ${i + 1} 条记录，第 ${j + 1} 个商品）`);
          return;
        }
        if (!isValidAmount(item.price)) {
          alert(`${locale.error.required.replace("{field}", locale.itemPrice)}（第 ${i + 1} 条记录，第 ${j + 1} 个商品）`);
          return;
        }
      }
    }

    try {
      if (editRecord) {
        // 编辑单条记录
        await updateReceiptRecord(editRecord.id!, records[0]);
        alert(locale.success.edit);
      } else if (records.length === 1) {
        // 保存单条记录
        await saveSingleReceipt(records[0]);
        alert(locale.success.saveSingle);
      } else {
        // 批量保存多条记录
        await saveMultipleReceipts(records);
        alert(locale.success.saveBatch);
      }
      onSuccess(); // 提交成功后触发回调（刷新页面/列表）
    } catch (error) {
      alert(locale.error.save.replace("{message}", (error as Error).message));
    }
  };


  return (
    <Card className="p-4 bg-white border border-gray-200 shadow-sm">
      <h3 className="text-lg font-medium mb-4">{locale.manualEntryTitle}</h3>
      <form onSubmit={handleSubmit} className="space-y-6">
        {records.map((record, recordIndex) => (
          <div key={recordIndex} className="p-4 border border-gray-100 rounded-lg space-y-4">
            {/* 商家名称 */}
            <div className="space-y-2">
              <Label htmlFor={`merchant-${recordIndex}`}>{locale.merchant}</Label>
              <Input
                id={`merchant-${recordIndex}`}
                value={record.merchant}
                onChange={(e) => updateRecordField(recordIndex, "merchant", e.target.value)}
                placeholder={locale.unknownMerchant}
                className="border-gray-300"
              />
            </div>

            {/* 消费时间 */}
            <div className="space-y-2">
              <Label htmlFor={`time-${recordIndex}`}>{locale.time}</Label>
              <Input
                id={`time-${recordIndex}`}
                type="datetime-local"
                value={record.time.replace(" ", "T")}
                onChange={(e) => updateRecordField(recordIndex, "time", e.target.value.replace("T", " "))}
                className="border-gray-300"
              />
            </div>

            {/* 消费金额 */}
            <div className="space-y-2">
              <Label htmlFor={`amount-${recordIndex}`}>{locale.amount}</Label>
              <Input
                id={`amount-${recordIndex}`}
                type="number"
                step="0.01"
                min="0.01"
                value={record.totalAmount}
                onChange={(e) => updateRecordField(recordIndex, "totalAmount", Number(e.target.value))}
                placeholder="10.50"
                className="border-gray-300"
              />
            </div>

            {/* 支出类别 */}
            <div className="space-y-2">
              <Label htmlFor={`category-${recordIndex}`}>{locale.category}</Label>
              <Select
                value={record.category}
                onValueChange={(value) => updateRecordField(recordIndex, "category", value)}
              >
                <SelectTrigger id={`category-${recordIndex}`} className="border-gray-300">
                  <SelectValue placeholder={locale.category} />
                </SelectTrigger>
                <SelectContent>
                  {locale.categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 商品明细 */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>{locale.items}</Label>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    // 新增商品明细
                    const newRecords = [...records];
                    newRecords[recordIndex].items.push({ name: "", price: 0 });
                    setRecords(newRecords);
                  }}
                >
                  {locale.addItem}
                </Button>
              </div>
              {record.items.length === 0 ? (
                <p className="text-sm text-gray-500">暂无商品明细，点击添加</p>
              ) : (
                <div className="space-y-3">
                  {record.items.map((item, itemIndex) => (
                    <div key={itemIndex} className="flex gap-2 items-end">
                      <Input
                        value={item.name}
                        onChange={(e) => updateItemField(recordIndex, itemIndex, "name", e.target.value)}
                        placeholder={locale.itemName}
                        className="flex-1 border-gray-300"
                      />
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={item.price}
                        onChange={(e) => updateItemField(recordIndex, itemIndex, "price", Number(e.target.value))}
                        placeholder={locale.itemPrice}
                        className="w-24 border-gray-300"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteItem(recordIndex, itemIndex)}
                      >
                        {locale.deleteItem}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* 提交按钮 */}
        <Button type="submit" className="w-full bg-black text-white hover:bg-gray-800">
          {editRecord ? locale.saveSingleBtn : records.length > 1 ? locale.saveBatchBtn : locale.saveSingleBtn}
        </Button>
      </form>
    </Card>
  );
}