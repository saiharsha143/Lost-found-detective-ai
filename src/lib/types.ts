export type ItemStatus = "lost" | "found";

export type Dossier = {
  id: string;
  caseId: string;
  status: ItemStatus;
  category: string;
  title: string;
  description: string;
  brand: string | null;
  color: string | null;
  distinctMarks: string | null;
  aiTags?: string | null;
  imageUrl: string | null;
  location: string;
  latitude: number;
  longitude: number;
  occurredAt: string;
  matchConfidence?: number;
};

export function toDossier(item: {
  id: string;
  caseId: string;
  status: string;
  category: string;
  title: string;
  description: string;
  brand: string | null;
  color: string | null;
  distinctMarks: string | null;
  aiTags?: string | null;
  imageUrl: string | null;
  location: string;
  latitude: number;
  longitude: number;
  occurredAt: Date;
}): Dossier {
  return {
    id: item.id,
    caseId: item.caseId,
    status: item.status as ItemStatus,
    category: item.category,
    title: item.title,
    description: item.description,
    brand: item.brand,
    color: item.color,
    distinctMarks: item.distinctMarks,
    imageUrl: item.imageUrl,
    location: item.location,
    latitude: item.latitude,
    longitude: item.longitude,
    occurredAt: item.occurredAt.toISOString(),
  };
}
