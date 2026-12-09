import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body: { action?: string } = await request.json();
  if (body.action !== "recover") return NextResponse.json({ error: "Unsupported case action." }, { status: 400 });
  const match = await prisma.match.findUnique({ where: { id } });
  if (!match || match.status !== "verified") return NextResponse.json({ error: "Ownership must be verified before closing a case." }, { status: 409 });
  await prisma.$transaction([
    prisma.item.updateMany({ where: { id: { in: [match.lostItemId, match.foundItemId] } }, data: { recovered: true } }),
    prisma.match.update({ where: { id }, data: { status: "recovered" } }),
    prisma.notification.create({ data: { title: "Item reunited", body: "A verified case has been marked recovered.", kind: "recovered" } }),
  ]);
  return NextResponse.json({ recovered: true });
}
