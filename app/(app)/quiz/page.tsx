"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, FileText, Loader2, RotateCcw, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

type QuizQuestion = {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
};

type DocumentOption = {
  id: string;
  name: string;
  status: string;
  extracted_text: string | null;
};

export default function QuizPage() {
  const [documents, setDocuments] = useState<DocumentOption[]>([]);
  const [documentId, setDocumentId] = useState("");
  const [count, setCount] = useState(15);
  const [customCount, setCustomCount] = useState("");
  const [difficulty, setDifficulty] = useState("Mixed");
  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);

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
        .eq("status", "reviewed")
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
      toast.error("This document has no extractable text for quiz generation.");
      return;
    }
    const questionCount = count === 0 ? Number(customCount) : count;
    if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 50) {
      toast.error("Enter a custom count between 1 and 50.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "quiz",
          documentContext: `Document title: ${selected.name}\n\n${selected.extracted_text.slice(0, 30000)}`,
          prompt: `Generate exactly ${questionCount} ${difficulty.toLowerCase()}-difficulty multiple-choice quiz questions based only on the document context. Every question must have exactly 4 options, one correct answer, and a short explanation. The answer value must exactly match one option. Return JSON only with this exact shape:
{"questions":[{"question":"...","options":["...","...","...","..."],"answer":"...","explanation":"..."}]}`,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Quiz generation failed.");
      const parsed = JSON.parse(data.text.replace(/```json|```/gi, "").trim());
      const questions = (parsed.questions || []).filter((question: QuizQuestion) =>
        question.question &&
        Array.isArray(question.options) &&
        question.options.length === 4 &&
        question.options.includes(question.answer)
      );
      if (!questions.length) throw new Error("The AI did not return valid quiz questions.");
      setQuiz(questions.slice(0, questionCount));

      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("quizzes").insert({
          document_id: selected.id,
          user_id: user.id,
          title: `${selected.name} Quiz`,
          settings: { difficulty, questionCount },
          questions,
        });
      }
      toast.success(`Generated ${questions.length} questions from ${selected.name}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Quiz generation failed.");
    } finally {
      setLoading(false);
    }
  }

  if (quiz.length) return <QuizView quiz={quiz} onNew={() => setQuiz([])} />;

  return (
    <div className="p-5 md:p-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Practice center</p>
        <h1 className="mt-1 text-2xl font-bold text-[#102a43] md:text-3xl">AI Quiz Generator</h1>
        <p className="mt-1 text-sm text-slate-500">Create a quiz automatically from a document you fully reviewed.</p>
      </header>

      <div className="mx-auto mt-10 max-w-2xl">
        <div className="surface rounded-3xl p-5 md:p-7">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-50 to-orange-100 text-amber-600">
            <ClipboardCheck size={23} />
          </span>
          <h2 className="mt-5 text-lg font-bold text-[#102a43]">Create a document quiz</h2>

          {loadingDocuments ? (
            <div className="mt-5 flex h-20 items-center justify-center text-sm text-slate-500">
              <Loader2 className="mr-2 animate-spin" size={18} /> Loading reviewed documents...
            </div>
          ) : documents.length ? (
            <label className="mt-5 block text-sm font-semibold text-[#102a43]">
              Reviewed document
              <select value={documentId} onChange={(event) => setDocumentId(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 outline-none">
                {documents.map((document) => <option key={document.id} value={document.id}>{document.name}</option>)}
              </select>
            </label>
          ) : (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-center gap-2 font-bold text-amber-800"><FileText size={18} />No reviewed documents</div>
              <p className="mt-2 text-sm leading-6 text-amber-700">Upload a file, review it, then click “Mark reviewed” on the Documents page.</p>
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-[#102a43]">
              Number of questions
              <select value={count} onChange={(event) => setCount(Number(event.target.value))} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3">
                <option value={15}>15 questions</option>
                <option value={20}>20 questions</option>
                <option value={0}>Custom</option>
              </select>
            </label>
            <label className="text-sm font-semibold text-[#102a43]">
              Difficulty
              <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3">
                {["Easy", "Medium", "Hard", "Mixed"].map((level) => <option key={level}>{level}</option>)}
              </select>
            </label>
          </div>

          {count === 0 && (
            <label className="mt-4 block text-sm font-semibold text-[#102a43]">
              Custom number (1–50)
              <input type="number" min={1} max={50} value={customCount} onChange={(event) => setCustomCount(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3" placeholder="Enter number of questions" />
            </label>
          )}

          <button
            onClick={generate}
            disabled={loading || loadingDocuments || !documents.length}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#102a43] to-blue-700 font-semibold text-white shadow-lg shadow-blue-200 disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : <Settings2 size={18} />}
            {loading ? "Generating from document..." : "Generate AI Quiz"}
          </button>
        </div>
      </div>
    </div>
  );
}

function QuizView({ quiz, onNew }: { quiz: QuizQuestion[]; onNew: () => void }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const question = quiz[index];
  const score = quiz.filter((item, questionIndex) => answers[questionIndex] === item.answer).length;

  if (submitted) {
    const percentage = quiz.length ? Math.round((score / quiz.length) * 100) : 0;
    return (
      <div className="p-5 md:p-8">
        <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/50">
          <p className="text-sm font-bold text-emerald-600">QUIZ COMPLETE</p>
          <div className="mx-auto mt-5 grid h-36 w-36 place-items-center rounded-full border-[10px] border-blue-100 bg-blue-50/50">
            <div><p className="text-4xl font-bold text-[#102a43]">{percentage}%</p><p className="text-xs text-slate-500">{score} of {quiz.length} correct</p></div>
          </div>
          <div className="mt-7 flex justify-center gap-3">
            <button onClick={() => { setSubmitted(false); setAnswers([]); setIndex(0); }} className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600"><RotateCcw size={16} />Retry</button>
            <button onClick={onNew} className="h-11 rounded-xl bg-[#102a43] px-5 text-sm font-semibold text-white">New Quiz</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 md:p-8">
      <div className="mx-auto mt-8 max-w-2xl">
        <div className="mb-4 flex items-center justify-between text-sm">
          <span className="font-semibold text-[#102a43]">Question {index + 1} of {quiz.length}</span>
          <span className="text-slate-400">{Math.round(((index + 1) / quiz.length) * 100)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600" style={{ width: `${((index + 1) / quiz.length) * 100}%` }} />
        </div>
        <div className="surface mt-5 rounded-3xl p-6">
          <h2 className="text-lg font-bold leading-7 text-[#102a43]">{question.question}</h2>
          <div className="mt-5 space-y-3">
            {question.options.map((option, optionIndex) => {
              const selected = answers[index] === option;
              return (
                <button
                  key={optionIndex}
                  onClick={() => setAnswers((current) => { const next = [...current]; next[index] = option; return next; })}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm transition ${selected ? "border-blue-400 bg-blue-50 text-blue-700 shadow-sm" : "border-slate-200 hover:border-blue-200 hover:bg-slate-50"}`}
                >
                  <span className={`grid h-7 w-7 place-items-center rounded-full border text-xs font-bold ${selected ? "border-blue-600 bg-blue-600 text-white" : ""}`}>
                    {selected ? <Check size={14} /> : String.fromCharCode(65 + optionIndex)}
                  </span>
                  {option}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-5 flex justify-between">
          <button disabled={index === 0} onClick={() => setIndex(index - 1)} className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm disabled:opacity-40"><ArrowLeft size={16} />Previous</button>
          {index === quiz.length - 1 ? (
            <button onClick={() => setSubmitted(true)} disabled={!answers[index]} className="h-11 rounded-xl bg-[#102a43] px-5 text-sm font-semibold text-white disabled:opacity-50">Submit Quiz</button>
          ) : (
            <button onClick={() => setIndex(index + 1)} disabled={!answers[index]} className="flex h-11 items-center gap-2 rounded-xl bg-[#102a43] px-4 text-sm font-semibold text-white disabled:opacity-50">Next<ArrowRight size={16} /></button>
          )}
        </div>
      </div>
    </div>
  );
}
