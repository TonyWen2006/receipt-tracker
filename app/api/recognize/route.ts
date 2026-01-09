// app/api/recognize/route.ts
import OpenAI from "openai";
import { NextResponse } from "next/server";

// 仅在服务端运行，安全初始化 AI 客户端
const openai = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY || "",
  baseURL: process.env.DASHSCOPE_BASE_URL || "https://dashscope.aliyuncs.com/compatible-mode/v1",
  timeout: 15000,
});

// 处理 POST 请求（客户端调用此接口识别收据）
export async function POST(request: Request) {
  try {
    const { imageBase64, prompt } = await request.json();

    // 验证参数
    if (!imageBase64) {
      return NextResponse.json({ error: "缺少收据图片" }, { status: 400 });
    }

    // 调用通义千问 API 识别收据
    const response = await openai.chat.completions.create({
      model: "qwen-turbo",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt || "识别这张收据的商家、时间、金额、类别、商品明细，返回JSON格式" },
            { type: "image_url", image_url: { url: imageBase64 } },
          ],
        },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    // 解析并返回结果
    const receiptData = JSON.parse(response.choices[0].message.content || "{}");
    return NextResponse.json({ 
      success: true, 
      data: receiptData 
    });

  } catch (error) {
    console.error("AI 识别失败：", error);
    return NextResponse.json({ 
      success: false, 
      error: (error as Error).message 
    }, { status: 500 });
  }
}