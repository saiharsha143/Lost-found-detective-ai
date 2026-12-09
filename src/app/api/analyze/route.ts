import { NextResponse } from "next/server";
import { analyzeItem } from "@/lib/ai";

export async function POST(request: Request) {
  const body: { description?: string; imageData?: string } = await request.json();
  const description = body.description?.trim() ?? "";
  if (body.imageData && body.imageData.length > 7_000_000) {
    return NextResponse.json({ error: "Image must be smaller than 5 MB." }, { status: 413 });
  }
  const result = await analyzeItem(description, body.imageData);
  return NextResponse.json(result);
}
