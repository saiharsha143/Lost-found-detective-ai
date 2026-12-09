import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toDossier } from "@/lib/types";

export async function GET() {
  const items = await prisma.item.findMany({
    where: { recovered: false },
    select: {
      id: true,
      caseId: true,
      status: true,
      category: true,
      title: true,
      description: true,
      brand: true,
      color: true,
      distinctMarks: true,
      imageUrl: true,
      location: true,
      latitude: true,
      longitude: true,
      occurredAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ items: items.map(toDossier) }, { headers: { "Cache-Control": "no-store" } });
}
