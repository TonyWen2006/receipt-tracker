import { NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import path from "path";
import { fileToBase64 } from "@/lib/ai";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("image") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No image received" },
        { status: 400 }
      );
    }

    // 临时保存图片（识别后自动清理，本项目用 Base64 直接处理，无需保存）
    const buffer = Buffer.from(await file.arrayBuffer());
    const filePath = path.join(process.cwd(), "public", "temp-share.jpg");
    await writeFile(filePath, buffer);

    // 转 Base64 并返回给前端（实际项目中可直接调用 AI 识别，此处简化）
    const base64 = await fileToBase64(file);
    return NextResponse.json({ base64, filename: file.name });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}