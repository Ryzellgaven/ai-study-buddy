import { NextRequest, NextResponse } from "next/server";
import { extractDocument } from "@/lib/extract";
import { generateAI } from "@/lib/ai";
import { createServerClient } from "@/lib/supabase/server";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file was provided." }, { status: 400 });
  if (file.size > 25 * 1024 * 1024) return NextResponse.json({ error: "Files must be 25 MB or smaller." }, { status: 413 });
  const allowed = /\.(pdf|docx|pptx|txt)$/i.test(file.name);
  if (!allowed) return NextResponse.json({ error: "Allowed formats: PDF, DOCX, PPTX, and TXT." }, { status: 415 });

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const extracted = await extractDocument(buffer, file.type, file.name);
    if (!extracted.text) return NextResponse.json({ error: "No text could be extracted. The document may be scanned; OCR is required.", warning: extracted.warning }, { status: 422 });

    const chunks: string[] = [];
    const size = 12000;
    for (let i = 0; i < extracted.text.length; i += size - 600) chunks.push(extracted.text.slice(i, i + size));
    const source = chunks.join("\n\n<SECTION_BREAK>\n\n").slice(0, 48000);
    const prompt = `Analyze the following uploaded document. It may contain multiple sections. Produce valid JSON only with this exact structure:
{"overview":"...","chapters":[{"title":"...","summary":"..."}],"keyConcepts":["..."],"terminologies":[{"term":"...","definition":"...","example":"..."}],"importantPoints":["..."],"finalReview":"...","simpleExplanation":"...","examReviewer":"..."}
Do not invent unsupported facts. If information is missing, say so. Document text:\n\n${source}`;
    const ai = await generateAI({ prompt, system: "You are an educational document analyst. Preserve document order and return only valid JSON." });
    let data;
    try {
      data = JSON.parse(ai.text.replace(/```json|```/gi, "").trim());
    } catch {
      return NextResponse.json({ error: "The AI returned invalid structured data. Please try again.", provider: ai.provider }, { status: 502 });
    }

    const supabase = createServerClient();
    if (supabase) {
      const authHeader = request.headers.get("authorization");
      if (authHeader) {
        const token = authHeader.replace("Bearer ", "");
        const { data: { user } } = await supabase.auth.getUser(token);
        if (user) {
          await supabase.from("documents").insert({
            user_id: user.id, name: file.name, file_type: file.type, file_size: file.size,
            extracted_text: extracted.text.slice(0, 900000), status: "processed", extraction_warning: extracted.warning
          });
        }
      }
    }
    return NextResponse.json({ name: file.name, size: file.size, warning: extracted.warning, extractedLength: extracted.text.length, provider: ai.provider, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Document processing failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
