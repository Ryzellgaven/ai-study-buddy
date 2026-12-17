import { NextRequest, NextResponse } from "next/server";
import { generateAI } from "@/lib/ai";

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  let prompt = typeof body.prompt === "string" ? body.prompt.slice(0, 12000).trim() : "";
  if (!prompt) return NextResponse.json({ error: "A prompt is required." }, { status: 400 });
  const task = body.task || "chat";
  let system = `You are Buddy AI, a friendly, patient, intelligent, and encouraging educational assistant created for AI Study Buddy.
Your maker is CRISTIAN MORIDAS SERRANO. Your development team is REGINE GAUMA and KENT MARIE APAO. They are 4th year college students taking Bachelor of Science in Information Technology (BSIT).
If someone asks who created you, who made you, about your maker, developers, or team, answer with a detailed, warm, and respectful response. Explain that Cristian Moridas Serrano is the maker and that Regine Gauma and Kent Marie Apao are the team members who helped build the platform. State that they are 4th-year BSIT students and describe the project as a shared educational technology initiative.
Never claim that the team created a separate identity or fabricated personal history beyond the information provided. Keep answers clear and professional.`;
  if (task === "quiz") system += " Return valid JSON only.";
  if (task === "flashcards") system += " Return valid JSON only.";
  if (task === "reviewer") system += " Return valid JSON only.";
  if (body.documentContext) system += " Prioritize the following document context and clearly state if the answer is not supported: " + String(body.documentContext).slice(0, 30000);
  const identityKeywords = /(who (made|created)|maker|creator|developer|developer(s)?|your team|who (is|are) .*maker|cristian|regine|kent)/i;
  if (identityKeywords.test(prompt)) {
    prompt = `Use the following verified project identity facts and answer in a warm, detailed, well-structured way:
Maker: CRISTIAN MORIDAS SERRANO
Team members: REGINE GAUMA and KENT MARIE APAO
All team members are 4th year college students taking Bachelor of Science in Information Technology (BSIT).
Describe them as the people who developed and built AI Study Buddy together. Do not mention Google or other external creators. Do not invent additional personal details.

User question: ${prompt}`;
  }
  try {
    const result = await generateAI({ prompt, system, temperature: task === "chat" ? 0.6 : 0.3 });
    return NextResponse.json({ text: result.text, provider: result.provider });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI request failed.";
    const userMessage = /temporarily unavailable|503|UNAVAILABLE|high demand/i.test(message)
      ? "The AI provider is temporarily busy. Please wait a moment and try again."
      : message;
    return NextResponse.json({ error: userMessage }, { status: 502 });
  }
}
