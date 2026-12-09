import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { scoreMatch } from "@/lib/matching";
import { analyzeItem, createItemEmbedding } from "@/lib/ai";

export const runtime = "nodejs";

type ReportInput = {
  status?: string;
  title?: string;
  category?: string;
  description?: string;
  brand?: string;
  color?: string;
  distinctMarks?: string;
  aiTags?: string[];
  hiddenDetails?: string[];
  imageUrl?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  occurredAt?: string;
  contactEmail?: string;
};

export async function GET() {
  const matches = await prisma.match.findMany({
    select: {
      id: true,
      imageScore: true,
      textScore: true,
      locationTimeScore: true,
      overallScore: true,
      status: true,
      lostItem: { select: { id: true, caseId: true, status: true, category: true, title: true, description: true, brand: true, color: true, distinctMarks: true, imageUrl: true, location: true, latitude: true, longitude: true, occurredAt: true } },
      foundItem: { select: { id: true, caseId: true, status: true, category: true, title: true, description: true, brand: true, color: true, distinctMarks: true, imageUrl: true, location: true, latitude: true, longitude: true, occurredAt: true } },
    },
    orderBy: { overallScore: "desc" },
  });
  return NextResponse.json({ matches });
}

export async function POST(request: Request) {
  const body = (await request.json()) as ReportInput;
  const required = ["lost", "found"];
  if (!body.status || !required.includes(body.status) || !body.title?.trim() || !body.description?.trim()) {
    return NextResponse.json({ error: "Status, title, and description are required." }, { status: 400 });
  }
  if (body.imageUrl && body.imageUrl.length > 7_000_000) {
    return NextResponse.json({ error: "Image must be smaller than 5 MB." }, { status: 413 });
  }
  const hiddenDetails = (body.hiddenDetails ?? []).map((detail) => detail.trim()).filter(Boolean).slice(0, 3);
  if (body.status === "found" && hiddenDetails.length < 2) {
    return NextResponse.json({ error: "Found-item reports need at least two private details for ownership verification." }, { status: 400 });
  }
  const coordinates = [body.latitude, body.longitude];
  if (coordinates.some((value) => typeof value !== "number" || !Number.isFinite(value))) {
    return NextResponse.json({ error: "Choose a valid map location." }, { status: 400 });
  }

  const analysis = body.aiTags?.length ? null : await analyzeItem(body.description.trim(), body.imageUrl || undefined);
  const aiTags = body.aiTags?.length ? body.aiTags : analysis?.tags ?? [];
  const embedding = await createItemEmbedding([
    body.title.trim(),
    body.description.trim(),
    body.category?.trim() || analysis?.category || "Personal item",
    body.brand?.trim() || analysis?.brand || "",
    body.color?.trim() || analysis?.color || "",
    body.distinctMarks?.trim() || analysis?.distinctMarks || "",
    ...aiTags,
  ].join(" "));
  const item = await prisma.item.create({
    data: {
      caseId: `CASE-${randomUUID().slice(0, 8).toUpperCase()}`,
      status: body.status,
      title: body.title.trim(),
      category: body.category?.trim() || "Personal item",
      description: body.description.trim(),
      brand: body.brand?.trim() || null,
      color: body.color?.trim() || null,
      distinctMarks: body.distinctMarks?.trim() || null,
      aiTags: JSON.stringify(aiTags),
      aiEmbedding: JSON.stringify(embedding.values),
      embeddingModel: embedding.model,
      hiddenDetails: JSON.stringify(hiddenDetails),
      imageUrl: body.imageUrl || null,
      location: body.location?.trim() || "Campus location",
      latitude: body.latitude as number,
      longitude: body.longitude as number,
      occurredAt: body.occurredAt ? new Date(body.occurredAt) : new Date(),
      contactEmail: body.contactEmail?.trim() || null,
    },
  });

  const candidates = await prisma.item.findMany({
    where: { status: body.status === "lost" ? "found" : "lost", recovered: false, id: { not: item.id } },
  });
  const matches = [];
  for (const candidate of candidates) {
    const lostItem = body.status === "lost" ? item : candidate;
    const foundItem = body.status === "found" ? item : candidate;
    const scores = scoreMatch(lostItem, foundItem);
    if (scores.overallScore < 32) continue;
    const match = await prisma.match.upsert({
      where: { lostItemId_foundItemId: { lostItemId: lostItem.id, foundItemId: foundItem.id } },
      update: scores,
      create: { lostItemId: lostItem.id, foundItemId: foundItem.id, ...scores },
    });
    matches.push(match);
    if (scores.overallScore >= 60) {
      await prisma.notification.create({
        data: {
          title: "Potential match detected",
          body: `${item.caseId} has a ${scores.overallScore}% match near ${item.location}.`,
        },
      });
    }
  }
  const publicItem = {
    id: item.id,
    caseId: item.caseId,
    status: item.status,
    title: item.title,
    description: item.description,
    category: item.category,
    location: item.location,
    occurredAt: item.occurredAt,
  };
  return NextResponse.json({
    item: publicItem,
    matches: matches.map(({ id, overallScore, imageScore, textScore, locationTimeScore, status }) => ({ id, overallScore, imageScore, textScore, locationTimeScore, status })).sort((a, b) => b.overallScore - a.overallScore),
  }, { status: 201 });
}
