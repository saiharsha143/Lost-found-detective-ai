import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const notifications = await prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: 10 });
    return NextResponse.json({ notifications });
  } catch (error) {
    console.error("Could not load notifications.", error);
    return NextResponse.json({ error: "Could not load notifications." }, { status: 500 });
  }
}
