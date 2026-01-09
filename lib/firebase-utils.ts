import { db } from "./firebase";
import {
  collection,
  addDoc,
  getDocs,
  orderBy,
  query,
  where,
  doc,
  updateDoc,
  deleteDoc,
  and,
} from "firebase/firestore";
import { getLocale } from "./utils";

// 定义消费记录类型（新增缺省字段）
export interface ReceiptItem {
  name: string;
  price: number;
}

export interface ReceiptRecord {
  id?: string;
  merchant: string;
  time: string;
  totalAmount: number;
  category: string;
  items: ReceiptItem[];
  createdAt: Date;
}

// 1. 保存单条消费记录
export const saveSingleReceipt = async (data: Omit<ReceiptRecord, "id" | "createdAt">) => {
  try {
    const locale = getLocale();
    // 数据校验
    if (!data.merchant) throw new Error(locale.error.required.replace("{field}", locale.merchant));
    if (!isValidDateTime(data.time)) throw new Error(locale.error.timeFormat);
    if (!isValidAmount(data.totalAmount)) throw new Error(locale.error.amount);
    if (!data.category) throw new Error(locale.error.required.replace("{field}", locale.category));

    const record: Omit<ReceiptRecord, "id"> = {
      ...data,
      createdAt: new Date(),
    };

    const docRef = await addDoc(collection(db, "receipts"), record);
    return { id: docRef.id, ...record };
  } catch (error) {
    throw new Error(`${getLocale().error.save.replace("{message}", (error as Error).message)}`);
  }
};

// 2. 批量保存消费记录（AI 多记录识别用）
export const saveMultipleReceipts = async (items: Omit<ReceiptRecord, "id" | "createdAt">[]) => {
  const locale = getLocale();
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error(locale.error.save.replace("{message}", "No valid records to save"));
  }

  try {
    const savedRecords: ReceiptRecord[] = [];
    for (const item of items) {
      // 单条数据校验
      if (!item.merchant) throw new Error(`${locale.merchant} ${locale.error.required}`);
      if (!isValidDateTime(item.time)) throw new Error(locale.error.timeFormat);
      if (!isValidAmount(item.totalAmount)) throw new Error(locale.error.amount);
      if (!item.category) throw new Error(`${locale.category} ${locale.error.required}`);

      const record: Omit<ReceiptRecord, "id"> = {
        ...item,
        createdAt: new Date(),
      };

      const docRef = await addDoc(collection(db, "receipts"), record);
      savedRecords.push({ id: docRef.id, ...record });
    }
    return savedRecords;
  } catch (error) {
    throw new Error(`${locale.error.save.replace("{message}", (error as Error).message)}`);
  }
};

// 3. 获取消费记录（支持筛选条件）
export const getReceiptRecords = async (filters?: {
  search?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
}) => {
  try {
    const baseQuery = collection(db, "receipts");
    const queryConstraints: any[] = [orderBy("time", "desc")];

    // 筛选条件处理
    if (filters) {
      // 搜索（商家/类别模糊匹配）
      if (filters.search) {
        queryConstraints.push(
          or(
            where("merchant", ">==", filters.search),
            where("merchant", "<=", filters.search + "\uf8ff"),
            where("category", ">==", filters.search),
            where("category", "<=", filters.search + "\uf8ff")
          )
        );
      }

      // 类别筛选
      if (filters.category && filters.category !== getLocale().allCategories) {
        queryConstraints.push(where("category", "==", filters.category));
      }

      // 日期范围筛选
      if (filters.startDate && filters.endDate) {
        const start = new Date(filters.startDate);
        const end = new Date(filters.endDate);
        end.setHours(23, 59, 59, 999);
        queryConstraints.push(
          where("time", ">=", start.toISOString()),
          where("time", "<=", end.toISOString())
        );
      }
    }

    const receiptsQuery = query(baseQuery, ...queryConstraints);
    const querySnapshot = await getDocs(receiptsQuery);

    // 格式化返回数据
    return querySnapshot.docs.map((doc) => {
      const data = doc.data() as Omit<ReceiptRecord, "id">;
      return {
        id: doc.id,
        merchant: data.merchant,
        time: data.time,
        totalAmount: Number(data.totalAmount),
        category: data.category,
        items: data.items as ReceiptItem[],
        createdAt: data.createdAt.toDate().toLocaleString(),
      };
    });
  } catch (error) {
    throw new Error(`${getLocale().error.fetch.replace("{message}", (error as Error).message)}`);
  }
};

// 4. 更新消费记录
export const updateReceiptRecord = async (
  id: string,
  data: Omit<ReceiptRecord, "id" | "createdAt">
) => {
  try {
    const locale = getLocale();
    const recordRef = doc(db, "receipts", id);
    await updateDoc(recordRef, data);
    return { id, ...data, createdAt: new Date() };
  } catch (error) {
    throw new Error(`${locale.error.save.replace("{message}", (error as Error).message)}`);
  }
};

// 5. 删除消费记录
export const deleteReceiptRecord = async (id: string) => {
  try {
    const recordRef = doc(db, "receipts", id);
    await deleteDoc(recordRef);
    return true;
  } catch (error) {
    throw new Error(`${getLocale().error.save.replace("{message}", (error as Error).message)}`);
  }
};

// 6. 统计消费总额
export const calculateTotalAmount = (records: ReceiptRecord[]): string => {
  if (!Array.isArray(records)) return "0.00";
  const total = records.reduce((sum, record) => sum + Number(record.totalAmount), 0);
  return total.toFixed(2);
};

// 7. 按类别统计消费
export const calculateCategoryAmount = (records: ReceiptRecord[]) => {
  const categoryMap: Record<string, number> = {};
  records.forEach((record) => {
    if (!categoryMap[record.category]) categoryMap[record.category] = 0;
    categoryMap[record.category] += Number(record.totalAmount);
  });
  return Object.entries(categoryMap).map(([name, value]) => ({
    name,
    value: Number(value.toFixed(2)),
  }));
};

// 8. 按商家统计消费排行
export const calculateMerchantRanking = (records: ReceiptRecord[]) => {
  const merchantMap: Record<string, number> = {};
  records.forEach((record) => {
    if (!merchantMap[record.merchant]) merchantMap[record.merchant] = 0;
    merchantMap[record.merchant] += Number(record.totalAmount);
  });
  return Object.entries(merchantMap)
    .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5); // 取前5名
};

// 辅助函数：验证时间格式
const isValidDateTime = (time: string): boolean => {
  return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(time);
};

// 辅助函数：验证金额格式
const isValidAmount = (amount: string | number): boolean => {
  const num = Number(amount);
  return !isNaN(num) && num > 0 && Number(num.toFixed(2)) === num;
};