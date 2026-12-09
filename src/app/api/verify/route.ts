import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isGeminiConfigured } from "@/lib/ai";

export const runtime = "nodejs";

type Question = { question: string; answer: string };
const fallbackQuestions = (details: string[]): Question[] =>
  details.slice(0, 3).map((answer, index) => ({
    question: [
      "Describe one specific detail that was not included in the public listing.",
      "What small item or marking would you find if you inspected it closely?",
      "What additional detail can you confirm about its contents or condition?",
    ][index],
    answer,
  }));

function isQuestionArray(value: unknown): value is Question[] {
  return Array.isArray(value) &&
    value.length >= 2 &&
    value.length <= 3 &&
    value.every((question) =>
      typeof question === "object" &&
      question !== null &&
      "question" in question &&
      typeof question.question === "string" &&
      Boolean(question.question) &&
      "answer" in question &&
      typeof question.answer === "string" &&
      Boolean(question.answer),
    );
}

export async function POST(request: Request) {
  try {
    const body: { matchId?: string; itemId?: string; sessionId?: string; answers?: string[]; action?: "start" | "answer" } =
      await request.json().catch(() => ({}));
    if (!body.matchId) return NextResponse.json({ error: "A match ID is required." }, { status: 400 });
    const match = await prisma.match.findUnique({
      where: { id: body.matchId },
      include: { lostItem: true, foundItem: true },
    });
    if (!match) return NextResponse.json({ error: "Match not found." }, { status: 404 });
    if (match.status === "recovered") return NextResponse.json({ error: "This case has already been closed." }, { status: 409 });
    if (body.action === "answer" && !body.sessionId) return NextResponse.json({ error: "A verification session is required." }, { status: 400 });

    if (body.action === "answer" && body.sessionId) {
      const session = await prisma.verificationSession.findUnique({ where: { id: body.sessionId } });
      if (!session || session.matchId !== match.id) return NextResponse.json({ error: "Verification session not found." }, { status: 404 });
      if (session.passed) return NextResponse.json({ passed: true, contactEmail: match.foundItem.contactEmail });
      if (session.attempts >= 5) return NextResponse.json({ error: "This verification session has reached its attempt limit. Start a new verification session." }, { status: 429 });
      const questions = JSON.parse(session.questions) as Question[];
      const answers = body.answers ?? [];
      const passed = questions.every((question, index) => {
        const expected = question.answer.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((word) => word.length > 3);
        const actual = (answers[index] ?? "").toLowerCase();
        return actual.trim().length >= 6 && expected.length > 0 &&
          expected.filter((word) => actual.includes(word)).length / expected.length >= 0.65;
      });
      await prisma.verificationSession.update({
        where: { id: session.id },
        data: { attempts: { increment: 1 }, passed },
      });
      if (passed) {
        await prisma.match.update({ where: { id: match.id }, data: { status: "verified" } });
        return NextResponse.json({ passed, contactEmail: match.foundItem.contactEmail });
      }
      return NextResponse.json({ passed, message: "Answers did not confirm enough hidden details. Review your item and try again." });
    }

    const details = JSON.parse(match.foundItem.hiddenDetails) as string[];
    let questions = fallbackQuestions(details);
    if (isGeminiConfigured() && process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const response = await ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: `Generate exactly ${Math.min(details.length, 3)} concise ownership questions from these private item details. Include an expected answer for each. Return only JSON array: [{"question":"...","answer":"..."}]. Details: ${JSON.stringify(details)}`,
        });
        const json = response.text?.match(/\[[\s\S]*\]/)?.[0];
        if (!json) throw new Error("Gemini returned no verification question JSON.");
        const generatedQuestions: unknown = JSON.parse(json);
        if (!isQuestionArray(generatedQuestions)) throw new Error("Gemini returned incomplete verification questions.");
        questions = generatedQuestions;
      } catch (error) {
        console.warn("Gemini verification generation failed; using private-detail questions.", error);
      }
    }
    const session = await prisma.verificationSession.create({ data: { matchId: match.id, questions: JSON.stringify(questions) } });
    return NextResponse.json({ sessionId: session.id, questions: questions.map(({ question }) => question) });
  } catch (error) {
    console.error("Ownership verification request failed.", error);
    return NextResponse.json({ error: "Verification could not be completed. Please try again." }, { status: 500 });
  }
}
