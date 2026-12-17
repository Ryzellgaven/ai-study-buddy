"use client";

import Link from "next/link";
import { ArrowRight, Bot, BookOpen, BrainCircuit, FileText, GraduationCap, Play, Sparkles } from "lucide-react";

const features = [
  ["Smart Summaries", "Get structured summaries, key concepts, terminology, and a final review.", FileText],
  ["AI Quizzes", "Generate 5–30 question quizzes matched to your uploaded lessons.", BrainCircuit],
  ["Study Flashcards", "Turn important concepts into interactive, spaced-repetition cards.", BookOpen],
  ["Buddy AI", "Ask questions with or without document context in an encouraging chat.", Bot],
] as const;

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-white">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
        <Link href="/" className="flex items-center gap-2 font-bold text-[#102a43]">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#102a43] text-white"><GraduationCap size={22}/></span>
          <span>AI Study Buddy</span>
        </Link>
        <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
          <a href="#features">Features</a><a href="#how">How it works</a><a href="#faq">FAQ</a>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login" className="px-3 py-2 text-sm font-semibold text-[#102a43]">Log in</Link>
          <Link href="/register" className="rounded-xl bg-[#102a43] px-4 py-2.5 text-sm font-semibold text-white shadow-sm">Get Started</Link>
        </div>
      </nav>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:px-8 lg:grid-cols-[1.05fr_.95fr] lg:py-24">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700"><Sparkles size={14}/> AI-powered learning made simple</div>
          <h1 className="max-w-3xl text-5xl font-bold leading-[1.05] tracking-tight text-[#102a43] md:text-7xl">Study Smarter.<br/><span className="text-blue-600">Learn Faster.</span><br/>Achieve More.</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">Upload your lessons, let AI simplify complicated topics, and turn learning materials into personalized quizzes, flashcards, and study reviewers.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="flex items-center gap-2 rounded-xl bg-[#102a43] px-5 py-3.5 font-semibold text-white shadow-lg shadow-slate-300">Get Started <ArrowRight size={18}/></Link>
            <a href="#features" className="flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3.5 font-semibold text-[#102a43]"><Play size={17}/> Explore Features</a>
          </div>
        </div>
        <div className="relative mx-auto h-[420px] w-full max-w-[520px]">
          <div className="absolute inset-5 rotate-3 rounded-[2rem] bg-blue-100"/>
          <div className="absolute inset-0 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4"><span className="h-3 w-3 rounded-full bg-red-400"/><span className="h-3 w-3 rounded-full bg-amber-400"/><span className="h-3 w-3 rounded-full bg-green-400"/></div>
            <div className="grid h-[330px] grid-cols-[90px_1fr] gap-4 pt-5">
              <div className="rounded-2xl bg-[#102a43] p-3 text-white"><div className="h-8 w-8 rounded-lg bg-white/10"/><div className="mt-5 space-y-3">{[1,2,3,4].map(i=><div key={i} className="h-2 rounded bg-white/20"/>)}</div></div>
              <div><div className="h-7 w-40 rounded-lg bg-slate-100"/><div className="mt-5 grid grid-cols-2 gap-3"><div className="h-24 rounded-2xl bg-blue-50 p-3"><div className="h-8 w-8 rounded-lg bg-blue-600"/><div className="mt-4 h-2 w-16 rounded bg-blue-200"/></div><div className="h-24 rounded-2xl bg-violet-50 p-3"><div className="h-8 w-8 rounded-lg bg-violet-500"/><div className="mt-4 h-2 w-16 rounded bg-violet-200"/></div></div><div className="mt-4 h-28 rounded-2xl border border-slate-100 p-4"><div className="h-3 w-28 rounded bg-slate-200"/><div className="mt-4 space-y-2">{[1,2,3].map(i=><div key={i} className="h-2 rounded bg-slate-100"/>)}</div></div></div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="bg-slate-50 px-5 py-20 md:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-xl text-center"><p className="text-sm font-bold text-blue-600">AI-POWERED FEATURES</p><h2 className="mt-3 text-3xl font-bold text-[#102a43] md:text-4xl">Everything you need to learn better</h2></div>
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">{features.map(([title,body,Icon])=><div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600"><Icon size={21}/></span><h3 className="mt-5 font-bold text-[#102a43]">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{body}</p></div>)}</div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div><p className="text-sm font-bold text-blue-600">HOW IT WORKS</p><h2 className="mt-3 text-3xl font-bold text-[#102a43] md:text-4xl">From document to understanding</h2></div>
          <div className="space-y-5">{[["1","Upload","Add PDF, DOCX, PPTX, or TXT learning materials."],["2","Understand","AI extracts the full document and creates structured learning content."],["3","Practice","Generate quizzes and flashcards, then track what you master."]].map(([n,title,body])=><div key={n} className="flex gap-4 rounded-2xl border border-slate-200 p-5"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#102a43] text-sm font-bold text-white">{n}</span><div><h3 className="font-bold text-[#102a43]">{title}</h3><p className="mt-1 text-sm text-slate-600">{body}</p></div></div>)}</div>
        </div>
      </section>

      <footer className="border-t border-slate-100 px-5 py-8 md:px-8"><div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>© 2026 AI Study Buddy</span><span>Built for curious minds.</span></div></footer>
    </main>
  );
}
