"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, FileText, Layers3, Loader2, RotateCcw, Shuffle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

type DocumentOption = {
  id: string;
  name: string;
  extracted_text: string | null;
};

type Flashcard = {
  front: string;
  back: string;
};

export default function FlashcardsPage() {
  const [documents, setDocuments] = useState<DocumentOption[]>([]);
  const [documentId, setDocumentId] = useState("");
  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [loading, setLoading] = useState(false);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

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
        .select("id,name,extracted_text")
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
      toast.error("Choose an uploaded document first.");
      return;
    }
    if (!selected.extracted_text?.trim()) {
      toast.error("This document has no extractable text.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "flashcards",
          documentContext: `Document title: ${selected.name}\n\n${selected.extracted_text.slice(0, 30000)}`,
          prompt: `Create 20 useful flashcards based only on the document context.
Do not invent facts. Use a clear question or term on the front and a specific, beginner-friendly explanation on the back.
Return JSON only with this exact shape:
{"cards":[{"front":"...","back":"..."}]}`,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Flashcard generation failed.");
      const parsed = JSON.parse(data.text.replace(/```json|```/gi, "").trim());
      const generated = (parsed.cards || []).filter((card: Flashcard) => card.front?.trim() && card.back?.trim()).slice(0, 20);
      if (!generated.length) throw new Error("The AI did not return valid flashcards.");
      setCards(generated);
      setOrder(generated.map((_: Flashcard, cardIndex: number) => cardIndex));
      setIndex(0);
      setFlipped(false);

      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await Promise.all(generated.map((card: Flashcard) => supabase.from("flashcards").insert({
          document_id: selected.id,
          user_id: user.id,
          front: card.front,
          back: card.back,
        })));
      }
      toast.success(`Generated ${generated.length} flashcards from ${selected.name}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Flashcard generation failed.");
    } finally {
      setLoading(false);
    }
  }

  function move(step: number) {
    setIndex((current) => (current + step + order.length) % order.length);
    setFlipped(false);
  }

  function shuffleCards() {
    setOrder((current) => [...current].sort(() => Math.random() - 0.5));
    setIndex(0);
    setFlipped(false);
  }

  return (
    <div className="p-5 md:p-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Learning cards</p>
        <h1 className="mt-1 text-2xl font-bold text-[#102a43] md:text-3xl">AI Flashcards</h1>
        <p className="mt-1 text-sm text-slate-500">Generate and review key concepts from your uploaded documents.</p>
      </header>

      {!cards.length ? (
        <div className="mx-auto mt-10 max-w-2xl">
          <div className="surface rounded-3xl p-5 md:p-7">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-50 to-blue-100 text-violet-600"><Layers3 size={23} /></span>
            <h2 className="mt-5 font-bold text-[#102a43]">Create document flashcards</h2>
            {loadingDocuments ? (
              <div className="mt-5 flex h-20 items-center justify-center text-sm text-slate-500"><Loader2 className="mr-2 animate-spin" size={18} />Loading documents...</div>
            ) : documents.length ? (
              <label className="mt-5 block text-sm font-semibold text-[#102a43]">
                Uploaded document
                <select value={documentId} onChange={(event) => setDocumentId(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3">
                  {documents.map((document) => <option key={document.id} value={document.id}>{document.name}</option>)}
                </select>
              </label>
            ) : (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <div className="flex items-center gap-2 font-bold text-amber-800"><FileText size={18} />No uploaded documents</div>
                <p className="mt-2 text-sm leading-6 text-amber-700">Upload a PDF, DOCX, PPTX, or TXT file on the Documents page first.</p>
              </div>
            )}
            <button onClick={generate} disabled={loading || loadingDocuments || !documents.length} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#102a43] to-violet-700 font-semibold text-white shadow-lg shadow-violet-200 disabled:opacity-50">
              {loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
              {loading ? "Generating flashcards..." : "Generate 20 AI Flashcards"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto mt-10 max-w-xl">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-500">Card {index + 1} of {order.length}</p>
            <button onClick={shuffleCards} className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold"><Shuffle size={15} />Shuffle</button>
          </div>
          <button onClick={() => setFlipped((current) => !current)} className="surface flex aspect-[4/2.3] w-full flex-col items-center justify-center rounded-3xl p-8 text-center shadow-xl transition-transform">
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600">{flipped ? "Answer" : "Front"}</p>
            <p className="mt-5 text-xl font-bold leading-8 text-[#102a43]">{cards[order[index]][flipped ? "back" : "front"]}</p>
            <p className="mt-6 text-xs text-slate-400">Click to flip</p>
          </button>
          <div className="mt-6 flex items-center justify-between">
            <button onClick={() => move(-1)} className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200"><ArrowLeft size={18} /></button>
            <button onClick={() => setFlipped(false)} className="flex h-11 items-center gap-2 rounded-xl px-4 text-sm text-slate-500"><RotateCcw size={16} />Front</button>
            <button onClick={() => move(1)} className="grid h-11 w-11 place-items-center rounded-xl bg-[#102a43] text-white"><ArrowRight size={18} /></button>
          </div>
          <button onClick={() => { setCards([]); setOrder([]); }} className="mx-auto mt-5 block text-sm font-semibold text-blue-600">Generate different cards</button>
        </div>
      )}
    </div>
  );
}
