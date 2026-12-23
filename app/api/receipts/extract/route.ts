import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  BatchReceiptExtractionSchema,
  CURRENCIES,
  EXPENSE_CATEGORIES,
  ReceiptExtractionSchema,
  getTodayISO,
  type ReceiptExtractionResult,
} from "@/lib/types/expense";

export const runtime = "nodejs";
export const maxDuration = 30;

const SYSTEM_PROMPT = `You are a fast, high-precision receipt and billing-statement extractor.
The image may be EITHER:
1) A single paper/digital receipt (extract 1 expense with its line items), OR
2) A multi-transaction list / statement screenshot (e.g. Octopus 八達通, Alipay, WeChat Pay, Apple Pay, Bank statement — extract EVERY expense row).

Rules:
- Skip income, top-ups, transfers-in, and refunds (positive "+" amounts like 轉賬/增值/充值/退款).
- For multi-transaction statement lists, keep "items": [] (do not duplicate the merchant name into items).
- For a single receipt with itemized products, extract each line item.
- Supported currencies: ${CURRENCIES.join(", ")} (default "HKD" for Hong Kong merchants/Octopus, "CNY" for Mainland China).
- Supported categories: ${EXPENSE_CATEGORIES.join(", ")}.
- If a field (like a cut-off date at the bottom of a screenshot) is missing or unclear, leave date as "" and add "date" to uncertain_fields.
- Return ONLY compact valid JSON with no markdown or extra text:
{"expenses":[{"merchant_name":"","date":"YYYY-MM-DD","total_amount":0,"currency":"HKD","category":"other","items":[{"name":"","quantity":1,"unit_price":0,"total_price":0}],"confidence":"high","uncertain_fields":[]}]}`;

function resolveProviderConfig() {
  const preferred = (process.env.VISION_PROVIDER || "").toLowerCase();
  const hasDeepSeek = Boolean(process.env.DEEPSEEK_API_KEY);
  const hasDashScope = Boolean(process.env.DASHSCOPE_API_KEY);

  const useDeepSeek =
    preferred === "deepseek" ||
    (preferred !== "dashscope" && hasDeepSeek);

  if (useDeepSeek) {
    return {
      provider: "deepseek" as const,
      apiKey: process.env.DEEPSEEK_API_KEY || "",
      baseUrl: process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com",
      model: process.env.DEEPSEEK_VISION_MODEL || "deepseek-flash",
    };
  }

  if (hasDashScope) {
    return {
      provider: "dashscope" as const,
      apiKey: process.env.DASHSCOPE_API_KEY || "",
      baseUrl:
        process.env.DASHSCOPE_BASE_URL ||
        "https://dashscope.aliyuncs.com/compatible-mode/v1",
      model: process.env.DASHSCOPE_VISION_MODEL || "qwen-vl-ocr",
    };
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json(
          { success: false, error: "Unauthorized" },
          { status: 401 }
        );
      }
    }

    const config = resolveProviderConfig();
    if (!config || !config.apiKey) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No vision API key configured. Set DEEPSEEK_API_KEY or DASHSCOPE_API_KEY in .env.local.",
        },
        { status: 500 }
      );
    }

    const body = await request.json();
    const imageBase64 =
      typeof body?.imageBase64 === "string" ? body.imageBase64 : "";

    if (!imageBase64 || !imageBase64.startsWith("data:image/")) {
      return NextResponse.json(
        { success: false, error: "Invalid or missing receipt image." },
        { status: 400 }
      );
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    const requestBody: Record<string, unknown> = {
      model: config.model,
      temperature: 0,
      max_tokens: 2200,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: { url: imageBase64 },
            },
            {
              type: "text",
              text: `Extract all expenses as compact JSON. Reference date: ${getTodayISO()}.`,
            },
          ],
        },
      ],
    };

    if (config.provider === "deepseek") {
      requestBody.thinking = { type: "disabled" };
      requestBody.response_format = { type: "json_object" };
    } else {
      requestBody.enable_thinking = false;
    }

    const apiRes = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(requestBody),
    }).finally(() => clearTimeout(timeoutId));

    const apiJson = await apiRes.json();
    if (!apiRes.ok) {
      const errMsg =
        apiJson?.error?.message || `Vision API error (HTTP ${apiRes.status})`;
      return NextResponse.json(
        { success: false, error: errMsg },
        {
          status:
            apiRes.status >= 400 && apiRes.status < 600 ? apiRes.status : 500,
        }
      );
    }

    const rawContent: string = apiJson?.choices?.[0]?.message?.content ?? "";
    const jsonString = extractJsonString(rawContent);
    const rawParsed = JSON.parse(jsonString);

    let extractedList: ReceiptExtractionResult[] = [];

    if (Array.isArray(rawParsed)) {
      const batch = BatchReceiptExtractionSchema.safeParse({
        expenses: rawParsed,
      });
      if (batch.success) extractedList = batch.data.expenses;
    } else if (rawParsed && Array.isArray(rawParsed.expenses)) {
      const batch = BatchReceiptExtractionSchema.safeParse(rawParsed);
      if (batch.success) extractedList = batch.data.expenses;
    } else {
      const single = ReceiptExtractionSchema.safeParse(rawParsed);
      if (single.success) extractedList = [single.data];
    }

    if (extractedList.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No valid expenses could be extracted from this image.",
        },
        { status: 422 }
      );
    }

    const normalized = extractedList.map(normalizeExtraction);

    return NextResponse.json({
      success: true,
      data: {
        expenses: normalized,
      },
    });
  } catch (error) {
    console.error("[/api/receipts/extract] error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to extract receipt.",
      },
      { status: 500 }
    );
  }
}

function normalizeExtraction(
  item: ReceiptExtractionResult
): ReceiptExtractionResult {
  const uncertain = new Set(item.uncertain_fields);
  const date = item.date || getTodayISO();

  if (!item.merchant_name) uncertain.add("merchant_name");
  if (!item.date) uncertain.add("date");
  if (item.total_amount <= 0) uncertain.add("total_amount");

  const items = item.items.map((line) => {
    const qty = line.quantity > 0 ? line.quantity : 1;
    const total =
      line.total_price > 0
        ? line.total_price
        : Number((line.unit_price * qty).toFixed(2));
    const unit =
      line.unit_price > 0
        ? line.unit_price
        : Number((total / qty).toFixed(2));
    return {
      name: line.name,
      quantity: qty,
      unit_price: unit,
      total_price: total,
    };
  });

  const uncertainFields = Array.from(uncertain);
  const confidence =
    uncertainFields.length >= 2 && item.confidence === "high"
      ? "medium"
      : item.confidence;

  return {
    ...item,
    date,
    total_amount: Math.abs(Number(item.total_amount.toFixed(2))),
    items,
    confidence,
    uncertain_fields: uncertainFields,
  };
}

function extractJsonString(text: string): string {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstObj = cleaned.indexOf("{");
  const firstArr = cleaned.indexOf("[");
  if (firstArr !== -1 && (firstObj === -1 || firstArr < firstObj)) {
    const lastArr = cleaned.lastIndexOf("]");
    if (lastArr > firstArr) return cleaned.slice(firstArr, lastArr + 1);
  }
  const lastObj = cleaned.lastIndexOf("}");
  if (firstObj !== -1 && lastObj > firstObj) {
    return cleaned.slice(firstObj, lastObj + 1);
  }
  return cleaned;
}
