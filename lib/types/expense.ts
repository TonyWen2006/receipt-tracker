import { z } from "zod";

export const EXPENSE_CATEGORIES = [
  "food",
  "transport",
  "shopping",
  "utilities",
  "entertainment",
  "housing",
  "health",
  "other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const CURRENCIES = ["HKD", "CNY", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  HKD: "HK$",
  CNY: "¥",
  USD: "$",
};

export const ExpenseItemSchema = z.object({
  name: z.string().trim().min(1),
  quantity: z.coerce.number().finite().positive().default(1),
  unit_price: z.coerce.number().finite().min(0).default(0),
  total_price: z.coerce.number().finite().min(0).default(0),
});

export type ExpenseItem = z.infer<typeof ExpenseItemSchema>;

export interface Expense {
  id: string;
  user_id: string;
  merchant_name: string;
  transaction_date: string; // YYYY-MM-DD
  total_amount: number;
  currency: Currency;
  category: ExpenseCategory;
  items: ExpenseItem[];
  notes: string;
  tags: string[];
  receipt_image_path: string | null;
  status: "draft" | "confirmed";
  created_at: string;
  updated_at: string;
}

export type ExpenseInput = Omit<
  Expense,
  "id" | "user_id" | "created_at" | "updated_at"
>;

export const ReceiptExtractionSchema = z.object({
  merchant_name: z.string().trim().default(""),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .or(z.literal(""))
    .default(""),
  total_amount: z.coerce.number().finite().min(0).default(0),
  currency: z
    .enum(CURRENCIES)
    .catch("HKD")
    .default("HKD"),
  category: z
    .enum(EXPENSE_CATEGORIES)
    .catch("other")
    .default("other"),
  items: z.array(ExpenseItemSchema).default([]),
  confidence: z.enum(["high", "medium", "low"]).catch("medium").default("medium"),
  uncertain_fields: z.array(z.string()).default([]),
});

export type ReceiptExtractionResult = z.infer<typeof ReceiptExtractionSchema>;

export const BatchReceiptExtractionSchema = z.object({
  expenses: z.array(ReceiptExtractionSchema).default([]),
});

export type BatchReceiptExtractionResult = z.infer<
  typeof BatchReceiptExtractionSchema
>;

export function getCurrencySymbol(currency: string): string {
  if (currency in CURRENCY_SYMBOLS) {
    return CURRENCY_SYMBOLS[currency as Currency];
  }
  return `${currency} `;
}

export function formatMoney(amount: number, currency: string = "HKD"): string {
  const num = Number.isFinite(amount) ? amount : 0;
  return `${getCurrencySymbol(currency)}${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
