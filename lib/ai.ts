import { OpenAI } from "openai";
import { getLocale } from "./utils";

// 初始化 OpenAI 客户端（适配通义千问兼容接口）
const openai = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY || "",
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1", // 固定兼容地址
  timeout: 15000, // 15秒超时
});

// 图片转 Base64（供 AI 识别用）
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

// 调用 AI 识别收据（支持多记录+缺省字段）
export const recognizeReceipt = async (file: File) => {
  try {
    const locale = getLocale();
    const imageBase64 = await fileToBase64(file);

    // AI 提示词（明确多记录+缺省字段规则，中英双语适配）
    const prompt = locale.language === "zh" 
      ? `识别收据中所有消费条目，每条需包含以下字段（严格按 JSON 数组返回，无多余内容）：
1. merchant：商家名称（无则返回 '未知商家'）；
2. time：消费时间（格式 YYYY-MM-DD HH:mm，无则用当前时间）；
3. totalAmount：正数金额（保留 2 位小数，如 39.99，必填）；
4. items：商品/服务明细（数组，每条含 name 和 price 字段，无则返回空数组 []）；
5. category：支出类别（自动匹配餐饮/交通/水电/购物/娱乐/其他，无则返回 '其他'）；
只要包含 time 和 totalAmount 即为有效条目，无需过滤，示例：
[{"merchant":"未知商家","time":"2026-01-07 12:30","totalAmount":39.99,"items":[],"category":"其他"},{"merchant":"麦当劳","time":"2026-01-07 18:45","totalAmount":25.50,"items":[{"name":"可乐","price":8.00},{"name":"薯条","price":17.50}],"category":"餐饮"}]`
      : `Recognize all transactions in the receipt. Each entry must include the following fields (return strictly as a JSON array, no extra content):
1. merchant: Merchant name (return 'Unknown Merchant' if not found);
2. time: Transaction time (format YYYY-MM-DD HH:mm, use current time if not found);
3. totalAmount: Positive amount (2 decimal places, e.g., 39.99, required);
4. items: Item details (array, each with name and price fields, return empty array [] if not found);
5. category: Expense category (automatically match Food & Beverage/Transport/Utilities/Shopping/Entertainment/Others, return 'Others' if not found);
An entry is valid as long as it contains time and totalAmount. Do not filter. Example:
[{"merchant":"Unknown Merchant","time":"2026-01-07 12:30","totalAmount":39.99,"items":[],"category":"Others"},{"merchant":"McDonald's","time":"2026-01-07 18:45","totalAmount":25.50,"items":[{"name":"Coke","price":8.00},{"name":"Fries","price":17.50}],"category":"Food & Beverage"}]`;

    // 调用通义千问 qwen-vl-plus 模型
    const response = await openai.chat.completions.create({
      model: "qwen-vl-plus",
      messages: [
        {
          role: "user",
          content: [
            { type: "image_url", image_url: { url: imageBase64 } },
            { type: "text", text: prompt },
          ],
        },
      ],
      temperature: 0.1, // 降低随机性
    });

    // 解析并清理 AI 返回结果
    const aiContent = response.choices[0].message.content || "";
    const cleanedContent = aiContent
      .replace(/^```json\s*/, "")
      .replace(/\s*```$/, "")
      .replace(/\\/g, "")
      .trim();

    // 1. 修正：明确类型定义（标记 totalAmount 为可选）
    let receiptItems = JSON.parse(cleanedContent) as Array<{
      merchant?: string;
      time?: string;
      totalAmount?: number | string; // 可能是数字/字符串，需兼容
      items?: Array<{ name: string; price: number }>;
      category?: string;
    }>;

    // 缺省字段填充（核心规则）
    const currentTime = new Date().toISOString().slice(0, 16).replace("T", " ");
    receiptItems = receiptItems
      // 2. 修正：过滤有效条目（确保 time 存在 + totalAmount 是有效数字）
      .filter(item => 
        item.time && 
        item.totalAmount !== undefined && 
        !isNaN(Number(item.totalAmount))
      )
      .map(item => ({
        merchant: item.merchant || (locale.language === "zh" ? "未知商家" : "Unknown Merchant"),
        time: item.time || currentTime,
        // 3. 修正：处理 totalAmount 可选性（转数字 + 确保正数+2位小数）
        totalAmount: Math.abs(Number(Number(item.totalAmount).toFixed(2))),
        items: item.items && Array.isArray(item.items) ? item.items : [],
        // 4. 修正：英文默认 category 与 locales 一致（改为 "Others"）
        category: item.category || (locale.language === "zh" ? "其他" : "Others"),
      }));

    return {
      items: receiptItems,
      message: locale.success.recognize.replace("{count}", receiptItems.length.toString()),
    };
  } catch (error) {
    throw new Error(`${getLocale().error.recognize.replace("{message}", (error as Error).message)}`);
  }
};