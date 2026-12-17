import Groq from "groq-sdk";

export type AiPromptOptions = { prompt: string; system?: string; temperature?: number };

export async function generateAI({ prompt, system, temperature = 0.3 }: AiPromptOptions) {
  if (process.env.GEMINI_API_KEY) {
    const configuredModel = process.env.GEMINI_MODEL;
    const models = [...new Set([
      "gemini-flash-lite-latest",
      configuredModel,
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
    ].filter((model): model is string => Boolean(model)))];
    for (const model of models) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30000);
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                systemInstruction: system ? { parts: [{ text: system }] } : undefined,
                contents: [{ role: "user", parts: [{ text: prompt }] }],
                generationConfig: { temperature },
              }),
              signal: controller.signal,
            }
          );
          if (!response.ok) {
            const detail = await response.text();
            throw new Error(`Gemini ${model} failed (${response.status}): ${detail.slice(0, 300)}`);
          }
          const result = await response.json();
          const text = result.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
          if (!text) throw new Error(`Gemini ${model} returned an empty response.`);
          return { text, provider: "gemini" };
        } finally {
          clearTimeout(timeout);
        }
      } catch (error) {
        console.error(`Gemini model ${model} failed`, error);
      }
    }

    if (!process.env.GROQ_API_KEY) throw new Error("The AI provider is temporarily unavailable. Please try again shortly.");
  }
  if (process.env.GROQ_API_KEY) {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
      temperature,
      messages: [
        ...(system ? [{ role: "system" as const, content: system }] : []),
        { role: "user" as const, content: prompt },
      ],
    });
    return { text: completion.choices[0]?.message?.content || "", provider: "groq" };
  }
  throw new Error("No AI provider is configured. Add GEMINI_API_KEY or GROQ_API_KEY.");
}
