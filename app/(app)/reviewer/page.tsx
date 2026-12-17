"use client";

import { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, FileText, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

type DocumentOption = {
  id: string;
  name: string;
  status: string;
  extracted_text: string | null;
};

type ReviewerData = {
  overview: string;
  keyTerms: Array<{ term: string; definition: string }>;
  sections: Array<{ title: string; explanation: string; examples: string[] }>;
  importantPoints: string[];
  practiceQuestions: Array<{ question: string; answer: string }>;
  quickReview: string[];
};

export default function ReviewerPage() {
  const [documents, setDocuments] = useState<DocumentOption[]>([]);
  const [documentId, setDocumentId] = useState("");
  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [loading, setLoading] = useState(false);
  const [reviewer, setReviewer] = useState<ReviewerData | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        if (active) setLoadingDocuments(false);
        return;
      }
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (active) setLoadingDocuments(false);
        return;
      }
      const { data, error } = await supabase
        .from("documents")
        .select("id,name,status,extracted_text")
        .eq("user_id", user.id)
        .not("extracted_text", "is", null)
        .order("created_at", { ascending: false });
      if (error) toast.error(error.message);
      if (active) {
        setDocuments(data || []);
        setDocumentId(data?.[0]?.id || "");
        setLoadingDocuments(false);
      }
    })();
    return () => { active = false; };
  }, []);

  async function generate() {
    const selected = documents.find((document) => document.id === documentId);
    if (!selected) {
      toast.error("Choose a completely reviewed document first.");
      return;
    }
    if (!selected.extracted_text?.trim()) {
      toast.error("This document has no extractable text for a reviewer.");
      return;
    }

    setLoading(true);
    setReviewer(null);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "reviewer",
          documentContext: `Document title: ${selected.name}\n\n${selected.extracted_text.slice(0, 30000)}`,
          prompt: `Create a specific but easy-to-understand study reviewer based only on the document context.
Do not repeat every sentence. Organize the material from foundational ideas to advanced ideas.
Explain each important concept clearly, define unfamiliar terms, and include examples when they are useful.
Return JSON only with this exact structure:
{"overview":"...","keyTerms":[{"term":"...","definition":"..."}],"sections":[{"title":"...","explanation":"...","examples":["..."]}],"importantPoints":["..."],"practiceQuestions":[{"question":"...","answer":"..."}],"quickReview":["..."]}`,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Reviewer generation failed.");
      const parsed = JSON.parse(data.text.replace(/```json|```/gi, "").trim());
      if (!parsed.overview || !Array.isArray(parsed.sections)) {
        throw new Error("The AI did not return a valid study reviewer.");
      }
      setReviewer(parsed as ReviewerData);
      toast.success(`Detailed reviewer generated from ${selected.name}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Reviewer generation failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-5 md:p-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Study reviewer</p>
        <h1 className="mt-1 text-2xl font-bold text-[#102a43] md:text-3xl">AI Study Reviewer</h1>
        <p className="mt-1 text-sm text-slate-500">Turn a fully reviewed document into a clear, structured study guide.</p>
      </header>

      <div className="mx-auto mt-8 max-w-5xl">
        <section className="surface rounded-3xl p-5 md:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-50 to-violet-100 text-blue-600">
              <BookOpen size={23} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-[#102a43]">Generate your document reviewer</h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">Select any uploaded document with extractable text. The explanation will use only facts from that document and organize them for effective revision.</p>
            </div>
          </div>

          {loadingDocuments ? (
            <div className="mt-5 flex h-20 items-center justify-center text-sm text-slate-500">
              <Loader2 className="mr-2 animate-spin" size={18} /> Loading reviewed documents...
            </div>
          ) : documents.length ? (
            <label className="mt-5 block text-sm font-semibold text-[#102a43]">
              Uploaded document
              <select value={documentId} onChange={(event) => setDocumentId(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3">
                {documents.map((document) => <option key={document.id} value={document.id}>{document.name}</option>)}
              </select>
            </label>
          ) : (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-center gap-2 font-bold text-amber-800"><FileText size={18} />No reviewed documents</div>
              <p className="mt-2 text-sm leading-6 text-amber-700">Upload a document and select “Mark reviewed” on the Documents page.</p>
            </div>
          )}

          <button onClick={generate} disabled={loading || loadingDocuments || !documents.length} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#102a43] to-blue-700 font-semibold text-white shadow-lg shadow-blue-200 disabled:opacity-50">
            {loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
            {loading ? "Creating detailed reviewer..." : "Generate Detailed Reviewer"}
          </button>
        </section>

        {reviewer && (
          <article className="mt-6 space-y-5">
            <section className="surface rounded-3xl p-5 md:p-7">
              <div className="flex items-center gap-2 text-emerald-600"><CheckCircle2 size={18} /><h2 className="font-bold">Review overview</h2></div>
              <p className="mt-3 text-sm leading-7 text-slate-600">{reviewer.overview}</p>
            </section>

            {reviewer.keyTerms?.length > 0 && (
              <section className="surface rounded-3xl p-5 md:p-7">
                <h2 className="text-lg font-bold text-[#102a43]">Key terms</h2>
                <dl className="mt-4 grid gap-3 md:grid-cols-2">
                  {reviewer.keyTerms.map((item, index) => (
                    <div key={`${item.term}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <dt className="font-bold text-blue-700">{item.term}</dt>
                      <dd className="mt-2 text-sm leading-6 text-slate-600">{item.definition}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {reviewer.sections?.length > 0 && (
              <section className="space-y-4">
                {reviewer.sections.map((section, index) => (
                  <div key={`${section.title}-${index}`} className="surface rounded-3xl p-5 md:p-7">
                    <div className="flex items-start gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-600 text-sm font-bold text-white">{index + 1}</span>
                      <div>
                        <h2 className="font-bold text-[#102a43]">{section.title}</h2>
                        <p className="mt-3 text-sm leading-7 text-slate-600">{section.explanation}</p>
                        {section.examples?.length > 0 && (
                          <div className="mt-4 rounded-2xl bg-blue-50/70 p-4">
                            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Examples</p>
                            <ul className="mt-2 space-y-2">{section.examples.map((example, exampleIndex) => <li key={exampleIndex} className="text-sm leading-6 text-slate-600">• {example}</li>)}</ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {reviewer.importantPoints?.length > 0 && (
              <section className="surface rounded-3xl p-5 md:p-7">
                <h2 className="font-bold text-[#102a43]">Important points</h2>
                <ul className="mt-4 space-y-3">{reviewer.importantPoints.map((point, index) => <li key={index} className="flex gap-3 text-sm leading-6 text-slate-600"><CheckCircle2 className="mt-1 shrink-0 text-emerald-500" size={16} />{point}</li>)}</ul>
              </section>
            )}

            {reviewer.practiceQuestions?.length > 0 && (
              <section className="surface rounded-3xl p-5 md:p-7">
                <h2 className="font-bold text-[#102a43]">Practice questions</h2>
                <div className="mt-4 space-y-3">
                  {reviewer.practiceQuestions.map((item, index) => (
                    <details key={index} className="rounded-2xl border border-slate-200 p-4">
                      <summary className="cursor-pointer text-sm font-semibold text-[#102a43]">{index + 1}. {item.question}</summary>
                      <p className="mt-3 border-t border-slate-100 pt-3 text-sm leading-6 text-slate-600"><span className="font-bold text-emerald-700">Answer:</span> {item.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {reviewer.quickReview?.length > 0 && (
              <section className="rounded-3xl bg-[#102a43] p-5 text-white md:p-7">
                <h2 className="font-bold">Quick review</h2>
                <ul className="mt-4 grid gap-3 md:grid-cols-2">{reviewer.quickReview.map((point, index) => <li key={index} className="rounded-xl bg-white/10 p-3 text-sm leading-6 text-blue-50"><span className="mr-2 font-bold text-blue-300">{index + 1}.</span>{point}</li>)}</ul>
              </section>
            )}
          </article>
        )}
      </div>
    </div>
  );
}
