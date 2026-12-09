import { GoogleGenAI } from "@google/genai";

export type ItemAnalysis = {
  category: string;
  brand: string | null;
  color: string | null;
  distinctMarks: string | null;
  conciseDescription: string;
  tags: string[];
  mode: "gemini" | "mock";
};

export function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.toLowerCase() !== "mock");
}

export async function analyzeItem(description: string, imageData?: string): Promise<ItemAnalysis> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (isGeminiConfigured() && apiKey) {
    const ai = new GoogleGenAI({ apiKey });
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
      {
        text: `Analyze this lost-and-found item. User description: ${description || "No description supplied."}
Return only JSON with category, brand, color, distinctMarks, conciseDescription, and tags (string array). Do not invent hidden ownership details.`,
      },
    ];
    if (imageData?.startsWith("data:image/")) {
      const match = imageData.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) throw new Error("Unsupported image data.");
      parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
    }
    const response = await ai.models.generateContent({ model: "gemini-3.8-flash", contents: parts });
    const json = response.text?.match(/\{[\s\S]*\}/)?.[0];
    if (!json) throw new Error("AI analysis returned an unreadable response.");
    const result = JSON.parse(json) as Partial<ItemAnalysis>;
    if (!result.category || !Array.isArray(result.tags)) throw new Error("AI analysis returned incomplete item attributes.");
    return {
      category: result.category,
      brand: result.brand ?? null,
      color: result.color ?? null,
      distinctMarks: result.distinctMarks ?? null,
      conciseDescription: result.conciseDescription || description,
      tags: result.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 20),
      mode: "gemini",
    };
  }

  const words = description.toLowerCase();
  const categories = ["electronics", "accessories", "drinkware", "keys", "clothing", "documents"];
  const category = categories.find((candidate) => words.includes(candidate.slice(0, -1)) || words.includes(candidate)) ?? "Personal item";
  const color = ["black", "blue", "red", "green", "brown", "white", "navy", "olive"].find((candidate) => words.includes(candidate)) ?? null;
  const tags = description.match(/[a-zA-Z0-9]+/g)?.slice(0, 12) ?? [];
  return {
    category,
    brand: null,
    color,
    distinctMarks: null,
    conciseDescription: description || "Item details pending.",
    tags,
    mode: "mock",
  };
}

export function createLocalEmbedding(text: string) {
  const vector = Array.from({ length: 256 }, () => 0);
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  for (const word of words) {
    let hash = 2166136261;
    for (let index = 0; index < word.length; index += 1) {
      hash = Math.imul(hash ^ word.charCodeAt(index), 16777619) >>> 0;
    }
    vector[hash % vector.length] += hash & 0x100 ? -1 : 1;
  }
  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return { values: vector.map((value) => value / magnitude), model: "local-hash-v1" };
}

export async function createItemEmbedding(text: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiConfigured() || !apiKey) return createLocalEmbedding(text);
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: text,
    config: { outputDimensionality: 256 },
  });
  const values = response.embeddings?.[0]?.values;
  if (!values?.length) throw new Error("Gemini did not return an item embedding.");
  return { values, model: "gemini-embedding-001" };
}

export function cosineSimilarity(left: number[], right: number[]) {
  if (!left.length || left.length !== right.length) return null;
  let dot = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }
  const denominator = Math.sqrt(leftMagnitude * rightMagnitude);
  return denominator ? dot / denominator : null;
}
