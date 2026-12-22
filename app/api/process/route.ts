import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { extractDocument } from "@/lib/extract";
import { generateAI } from "@/lib/ai";
import { createServerClient } from "@/lib/supabase/server";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ error: "Invalid multipart upload request." }, { status: 400 });
    }
    const file = form.get("file");
    if (!(file instanceof Blob) || typeof (file as File).name !== "string") {
      return NextResponse.json({ error: "No file was provided." }, { status: 400 });
    }
    const uploadedFile = file as File;
    if (uploadedFile.size > 25 * 1024 * 1024) return NextResponse.json({ error: "Files must be 25 MB or smaller." }, { status: 413 });
    const allowed = /\.(pdf|docx|pptx|txt)$/i.test(uploadedFile.name);
    if (!allowed) return NextResponse.json({ error: "Allowed formats: PDF, DOCX, PPTX, and TXT." }, { status: 415 });

    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    const token = authHeader.slice("Bearer ".length);
    const supabase = createServerClient();
    if (!supabase) return NextResponse.json({ error: "Supabase server configuration is missing." }, { status: 500 });
    const { data: documentBucket } = await supabase.storage.getBucket("documents");
    if (!documentBucket) {
      const { error: bucketError } = await supabase.storage.createBucket("documents", { public: false });
      if (bucketError && !bucketError.message.toLowerCase().includes("already exists")) {
        return NextResponse.json({ error: `Could not create document storage: ${bucketError.message}` }, { status: 500 });
      }
    }
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

    const buffer = Buffer.from(await uploadedFile.arrayBuffer());
    const extracted = await extractDocument(buffer, uploadedFile.type, uploadedFile.name);

    const safeName = uploadedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${user.id}/${randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from("documents").upload(storagePath, buffer, {
      contentType: uploadedFile.type || "application/octet-stream",
      upsert: false,
    });
    if (uploadError) return NextResponse.json({ error: `File storage failed: ${uploadError.message}` }, { status: 500 });

    const { data: documentRecord, error: documentError } = await supabase
      .from("documents")
      .insert({
        user_id: user.id,
        name: uploadedFile.name,
        file_type: uploadedFile.type || uploadedFile.name.split(".").pop()?.toUpperCase() || "Document",
        file_size: uploadedFile.size,
        storage_path: storagePath,
        extracted_text: extracted.text ? extracted.text.slice(0, 900000) : null,
        status: extracted.text ? "processing" : "uploaded",
        extraction_warning: extracted.warning || (extracted.text ? "" : "No text could be extracted."),
      })
      .select("id")
      .single();
    if (documentError || !documentRecord) {
      await supabase.storage.from("documents").remove([storagePath]);
      return NextResponse.json({ error: `Could not save document: ${documentError?.message || "Unknown database error"}` }, { status: 500 });
    }

    let data: Record<string, unknown> | null = null;
    let aiProvider = "none";
    if (extracted.text) {
      const chunks: string[] = [];
      const size = 12000;
      for (let i = 0; i < extracted.text.length; i += size - 600) chunks.push(extracted.text.slice(i, i + size));
      const source = chunks.join("\n\n<SECTION_BREAK>\n\n").slice(0, 48000);
      const prompt = `Analyze the following uploaded document. It may contain multiple sections. Produce valid JSON only with this exact structure:
{"overview":"...","chapters":[{"title":"...","summary":"..."}],"keyConcepts":["..."],"terminologies":[{"term":"...","definition":"...","example":"..."}],"importantPoints":["..."],"finalReview":"...","simpleExplanation":"...","examReviewer":"..."}
Do not invent unsupported facts. If information is missing, say so. Document text:\n\n${source}`;
      try {
        const ai = await generateAI({ prompt, system: "You are an educational document analyst. Preserve document order and return only valid JSON." });
        aiProvider = ai.provider;
        data = JSON.parse(ai.text.replace(/```json|```/gi, "").trim());
      } catch {
        data = null;
      }
    }

    await supabase.from("documents").update({
      status: data ? "processed" : "uploaded",
      extraction_warning: extracted.warning,
    }).eq("id", documentRecord.id);
    if (data) {
      await supabase.from("summaries").insert({
        document_id: documentRecord.id,
        user_id: user.id,
        content: data,
      });
    }
    return NextResponse.json({
      name: uploadedFile.name,
      size: uploadedFile.size,
      documentId: documentRecord.id,
      warning: extracted.warning,
      extractedLength: extracted.text.length,
      provider: aiProvider,
      data,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Document processing failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    const token = authHeader.slice("Bearer ".length);
    const supabase = createServerClient();
    if (!supabase) return NextResponse.json({ error: "Supabase server configuration is missing." }, { status: 500 });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

    const documentId = request.nextUrl.searchParams.get("documentId");
    if (!documentId) return NextResponse.json({ error: "Document ID is required." }, { status: 400 });
    const { data: documentRecord, error: findError } = await supabase
      .from("documents")
      .select("storage_path")
      .eq("id", documentId)
      .eq("user_id", user.id)
      .single();
    if (findError || !documentRecord) return NextResponse.json({ error: "Document not found." }, { status: 404 });
    if (documentRecord.storage_path) {
      await supabase.storage.from("documents").remove([documentRecord.storage_path]);
    }
    const { error: deleteError } = await supabase
      .from("documents")
      .delete()
      .eq("id", documentId)
      .eq("user_id", user.id);
    if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete the document.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
