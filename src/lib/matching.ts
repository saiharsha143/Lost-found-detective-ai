import type { Item } from "@prisma/client";
import { cosineSimilarity } from "@/lib/ai";

function tokens(value: string) {
  return new Set(value.toLowerCase().match(/[a-z0-9]+/g) ?? []);
}

function textSimilarity(left: string, right: string) {
  const a = tokens(left);
  const b = tokens(right);
  const overlap = [...a].filter((word) => b.has(word) && word.length > 2).length;
  return Math.round((overlap / Math.max(1, new Set([...a, ...b]).size)) * 100);
}

function distanceKm(a: Item, b: Item) {
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const value =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

export function scoreMatch(a: Item, b: Item) {
  const descriptionA = `${a.title} ${a.description} ${a.category} ${a.brand ?? ""} ${a.color ?? ""} ${a.distinctMarks ?? ""} ${a.aiTags ?? ""}`;
  const descriptionB = `${b.title} ${b.description} ${b.category} ${b.brand ?? ""} ${b.color ?? ""} ${b.distinctMarks ?? ""} ${b.aiTags ?? ""}`;
  const lexicalScore = textSimilarity(descriptionA, descriptionB);
  let textScore = lexicalScore;
  if (a.embeddingModel && a.embeddingModel === b.embeddingModel && a.aiEmbedding && b.aiEmbedding) {
    const similarity = cosineSimilarity(JSON.parse(a.aiEmbedding) as number[], JSON.parse(b.aiEmbedding) as number[]);
    if (similarity !== null) {
      const embeddingScore = Math.max(0, Math.min(100, Math.round(((similarity - 0.1) / 0.9) * 100)));
      textScore = Math.round(lexicalScore * 0.55 + embeddingScore * 0.45);
    }
  }
  const visualFeaturesA = tokens(`${a.title} ${a.brand ?? ""} ${a.color ?? ""} ${a.distinctMarks ?? ""} ${a.aiTags ?? ""}`);
  const visualFeaturesB = tokens(`${b.title} ${b.brand ?? ""} ${b.color ?? ""} ${b.distinctMarks ?? ""} ${b.aiTags ?? ""}`);
  const featureOverlap = [...visualFeaturesA].filter((word) => word.length > 2 && visualFeaturesB.has(word)).length;
  const visual = Math.min(98, Math.round((featureOverlap / Math.max(1, new Set([...visualFeaturesA, ...visualFeaturesB]).size)) * 100));
  const distance = distanceKm(a, b);
  const hoursApart = Math.abs(a.occurredAt.getTime() - b.occurredAt.getTime()) / 3_600_000;
  const locationTimeScore = Math.max(0, Math.round(100 - distance * 10 - hoursApart * 0.8));
  const overallScore = Math.round(visual * 0.4 + textScore * 0.35 + locationTimeScore * 0.25);
  return { imageScore: visual, textScore, locationTimeScore, overallScore };
}
