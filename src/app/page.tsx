import { prisma } from "@/lib/prisma";
import { toDossier } from "@/lib/types";
import HomeScreen from "@/components/HomeScreen";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [items, matches] = await Promise.all([
    prisma.item.findMany({
      where: { recovered: false },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.match.findMany({
      where: { status: { not: "recovered" } },
      select: { lostItemId: true, foundItemId: true, overallScore: true },
    }),
  ]);
  const confidenceByItem = new Map<string, number>();
  for (const match of matches) {
    confidenceByItem.set(match.lostItemId, Math.max(match.overallScore, confidenceByItem.get(match.lostItemId) ?? 0));
    confidenceByItem.set(match.foundItemId, Math.max(match.overallScore, confidenceByItem.get(match.foundItemId) ?? 0));
  }
  return <HomeScreen items={items.map((item) => ({ ...toDossier(item), matchConfidence: confidenceByItem.get(item.id) ?? 0 }))} />;
}
