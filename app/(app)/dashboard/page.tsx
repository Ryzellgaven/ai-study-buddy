"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Bot, FileText, Flame, Layers3, ClipboardCheck, Upload, Sparkles, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { LucideIcon } from "lucide-react";

function documentTypeLabel(fileName: string, fileType: string | null) {
  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith(".pdf") || fileType?.includes("pdf")) return "PDF";
  if (lowerName.endsWith(".docx") || fileType?.includes("wordprocessingml")) return "DOCX";
  if (lowerName.endsWith(".pptx") || fileType?.includes("presentationml")) return "PPTX";
  if (lowerName.endsWith(".txt") || fileType?.startsWith("text/")) return "TXT";
  const extension = fileName.split(".").pop();
  return extension && extension !== fileName ? extension.toUpperCase() : "Document";
}

export default function Dashboard() {
  const [name,setName]=useState("Learner"); const [documentCount,setDocumentCount]=useState(0); const [summaryCount,setSummaryCount]=useState(0); const [quizCount,setQuizCount]=useState(0); const [average,setAverage]=useState(0); const [recent,setRecent]=useState<Array<{id:string;name:string;file_type:string|null;created_at:string}>>([]); const [today,setToday]=useState("Today");
  useEffect(()=>{setToday(new Intl.DateTimeFormat("en",{weekday:"long",month:"long",day:"numeric"}).format(new Date()))},[]);
  useEffect(()=>{
    let active=true;
    async function loadDashboard(){
      if(!process.env.NEXT_PUBLIC_SUPABASE_URL)return;
      const supabase=createClient();
      const {data:{user}}=await supabase.auth.getUser();
      if(!user||!active)return;
      const [{data:profile},{count:documents},{count:summaries},{count:quizzes},{data:attempts},{data:files}]=await Promise.all([
        supabase.from("profiles").select("full_name").eq("id",user.id).maybeSingle(),
        supabase.from("documents").select("id",{count:"exact",head:true}).eq("user_id",user.id),
        supabase.from("summaries").select("id",{count:"exact",head:true}).eq("user_id",user.id),
        supabase.from("quizzes").select("id",{count:"exact",head:true}).eq("user_id",user.id),
        supabase.from("quiz_attempts").select("percentage").eq("user_id",user.id),
        supabase.from("documents").select("id,name,file_type,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(5),
      ]);
      if(!active)return;
      setName(profile?.full_name||user.user_metadata?.full_name||"Learner");
      setDocumentCount(documents||0);
      setSummaryCount(summaries||0);
      setQuizCount(quizzes||0);
      setAverage(attempts?.length?Math.round(attempts.reduce((sum,a)=>sum+(a.percentage||0),0)/attempts.length):0);
      setRecent(files||[]);
    }
    loadDashboard();
    const handleUpdate=(event:Event)=>{
      const detail=(event as CustomEvent<{fullName?:string}>).detail;
      if(detail?.fullName)setName(detail.fullName);
    };
    window.addEventListener("profile-updated",handleUpdate);
    return()=>{active=false;window.removeEventListener("profile-updated",handleUpdate)};
  },[]);
  const stats: Array<[string,string|number,LucideIcon,string,string]>=[["Documents",documentCount,FileText,"text-blue-600","bg-blue-50"],["Summaries",summaryCount,FileText,"text-violet-600","bg-violet-50"],["Quizzes",quizCount,ClipboardCheck,"text-amber-600","bg-amber-50"],["Avg. score",`${average}%`,Sparkles,"text-emerald-600","bg-emerald-50"]];
  const quote="Success is the sum of small efforts repeated day in and day out.";
  return (
    <div className="dashboard-mobile min-h-screen pb-8">
      <section className="dashboard-hero mx-4 mt-4 rounded-[28px] px-5 pb-5 pt-5 md:mx-8 md:mt-7 md:px-7">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-100/80">{today}</p><h1 className="mt-2 max-w-sm text-[27px] font-bold leading-tight tracking-tight text-white md:text-4xl">Good to see you, {name.split(" ")[0]}</h1><p className="mt-2 text-sm text-blue-100/80">Ready for a focused study session?</p></div>
          <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/10"><span className="h-3 w-3 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20"/></span>
        </div>
        <Link href="/documents" className="dashboard-upload mt-5 flex items-center justify-between rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-[#102a43] shadow-lg shadow-blue-950/20"><span className="flex items-center gap-2"><Upload size={18} className="text-blue-600"/>Upload study material</span><ChevronRight size={18}/></Link>
      </section>
      <section className="mx-4 mt-4 grid grid-cols-2 gap-3 md:mx-8 lg:grid-cols-4">{stats.map(([label,value,Icon,color,bg])=><div key={String(label)} className="dashboard-stat rounded-[22px] border border-white/70 bg-white/90 p-4 shadow-[0_10px_30px_rgba(31,78,121,.07)]"><div className={`grid h-9 w-9 place-items-center rounded-xl ${String(bg)} ${String(color)}`}><Icon size={17}/></div><p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-slate-400">{String(label)}</p><p className="mt-0.5 text-2xl font-bold text-[#102a43]">{String(value)}</p></div>)}</section>
      <section className="mx-4 mt-7 md:mx-8"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold text-[#102a43]">Create & study</h2><span className="text-xs font-semibold text-slate-400">Quick tools</span></div><div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Quick href="/assistant" icon={Bot} label="Ask AI" tone="quick-primary"/><Quick href="/quiz" icon={ClipboardCheck} label="Generate quiz"/><Quick href="/flashcards" icon={Layers3} label="Flashcards"/><Quick href="/documents" icon={FileText} label="My materials"/></div></section>
      <section className="mx-4 mt-7 grid gap-4 md:mx-8 md:grid-cols-[1fr_240px]">
        <div className="overflow-hidden rounded-[22px] border border-slate-200/70 bg-white shadow-[0_12px_35px_rgba(31,78,121,.06)]"><div className="flex items-center justify-between px-4 pb-2 pt-4"><h2 className="font-bold text-[#102a43]">Recent materials</h2><Link href="/documents" className="flex items-center gap-1 text-xs font-bold text-blue-600">View all <ArrowUpRight size={14}/></Link></div>{recent.length?recent.slice(0,4).map((file)=><Link href="/documents" key={file.id} className="flex items-center gap-3 border-t border-slate-100 px-4 py-3.5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><FileText size={18}/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-[#102a43]" title={file.name}>{file.name}</p><p className="mt-0.5 text-xs text-slate-400">{documentTypeLabel(file.name,file.file_type)} · {new Date(file.created_at).toLocaleDateString([], {month:"short",day:"numeric"})}</p></div><ChevronRight size={16} className="text-slate-300"/></Link>):<div className="p-7 text-center text-sm text-slate-400">No study materials yet</div>}</div>
        <div className="dashboard-streak rounded-[22px] p-5 text-white"><div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15"><Flame size={20}/></span></div><p className="mt-5 text-xs font-semibold uppercase tracking-widest text-white/60">Daily focus</p><p className="mt-1 text-xl font-bold">Keep going!</p><p className="mt-2 text-sm leading-5 text-white/70">One small session today builds momentum.</p></div>
      </section>
    </div>
  );
}
function Quick({href,icon:Icon,label,tone=""}:{href:string;icon:typeof Upload;label:string;tone?:string}){return <Link href={href} className={`quick-action flex min-h-24 flex-col justify-between rounded-[20px] p-4 ${tone}`}><Icon size={21}/><span className="mt-3 text-left text-sm font-semibold">{label}</span></Link>}
