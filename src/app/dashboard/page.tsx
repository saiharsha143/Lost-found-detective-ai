import { prisma } from "@/lib/prisma";
import { toDossier } from "@/lib/types";
import DashboardWorkspace from "@/components/DashboardWorkspace";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  const { case: initialCaseId } = await searchParams;
  const [matches, items, notifications] = await Promise.all([
    prisma.match.findMany({
      where: { status: { not: "recovered" } },
      include: {
        lostItem: { select: { id: true, caseId: true, status: true, category: true, title: true, description: true, brand: true, color: true, distinctMarks: true, imageUrl: true, location: true, latitude: true, longitude: true, occurredAt: true } },
        foundItem: { select: { id: true, caseId: true, status: true, category: true, title: true, description: true, brand: true, color: true, distinctMarks: true, imageUrl: true, location: true, latitude: true, longitude: true, occurredAt: true } },
      },
      orderBy: { overallScore: "desc" },
    }),
    prisma.item.findMany({
      where: { recovered: false },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, caseId: true, status: true, category: true, title: true, description: true, brand: true, color: true, distinctMarks: true, imageUrl: true, location: true, latitude: true, longitude: true, occurredAt: true },
    }),
    prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  const safeMatches = matches.map((match) => ({
    id: match.id,
    imageScore: match.imageScore,
    textScore: match.textScore,
    locationTimeScore: match.locationTimeScore,
    overallScore: match.overallScore,
    status: match.status,
    lostItem: toDossier(match.lostItem),
    foundItem: toDossier(match.foundItem),
  }));
  return <DashboardWorkspace initialMatches={safeMatches} initialCases={items.map(toDossier)} initialNotifications={notifications.map((notice) => ({ ...notice, createdAt: notice.createdAt.toISOString() }))} initialCaseId={initialCaseId} />;
}
