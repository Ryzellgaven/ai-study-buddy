"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Bot, FileText, Flame, Layers3, ClipboardCheck, Upload, Sparkles } from "lucide-react";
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
    <div className="p-5 md:p-8">
      <header className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{today}</p><h1 className="mt-1 text-2xl font-bold text-[#102a43] md:text-3xl">Welcome back, {name.split(" ")[0]} <span aria-hidden="true">👋</span></h1></div><span className="relative grid h-11 w-11 place-items-center rounded-full border border-blue-100 bg-white shadow-sm"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500"/></span></header>
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">{stats.map(([label,value,Icon,color,bg])=><div key={String(label)} className="stat-card surface rounded-2xl p-4"><div className={`grid h-10 w-10 place-items-center rounded-xl ${String(bg)} ${String(color)} transition group-hover:scale-110`}><Icon size={19}/></div><p className="mt-4 text-xs font-semibold text-slate-500">{String(label)}</p><p className="mt-1 text-2xl font-bold text-[#102a43]">{String(value)}</p></div>)}</div>
      <div className="mt-6 grid gap-5 lg:grid-cols-[1.55fr_.75fr]">
        <section><h2 className="mb-3 font-bold text-[#102a43]">Quick actions</h2><div className="grid grid-cols-2 gap-3 md:grid-cols-3"><Quick href="/documents" icon={Upload} label="Upload material" tone="quick-primary"/><Quick href="/assistant" icon={Bot} label="Ask AI Assistant"/><Quick href="/quiz" icon={ClipboardCheck} label="Generate quiz"/><Quick href="/flashcards" icon={Layers3} label="Create flashcards"/><Quick href="/documents" icon={FileText} label="My study materials"/></div></section>
        <section className="surface streak-card rounded-2xl p-5"><div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-500"><Flame size={21}/></span><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-600">Learning streak</span></div><p className="mt-5 font-bold text-[#102a43]">Keep going!</p><p className="mt-2 text-sm leading-6 text-slate-500">“{quote}”</p></section>
      </div>
      <section className="mt-8"><div className="mb-3 flex items-center justify-between"><h2 className="font-bold text-[#102a43]">Recent study materials</h2><Link href="/documents" className="flex items-center gap-1 text-sm font-semibold text-blue-600">View all <ArrowUpRight size={15}/></Link></div><div className="surface overflow-hidden rounded-2xl">{recent.length?recent.map((file)=><Link href="/documents" key={file.id} className="document-row flex items-center gap-3 border-b border-slate-100 px-4 py-4 last:border-0"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><FileText size={19}/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-[#102a43]" title={file.name}>{file.name}</p><p className="mt-1 flex items-center gap-2 text-xs text-slate-400"><span className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-500">{documentTypeLabel(file.name,file.file_type)}</span><span>{new Date(file.created_at).toLocaleDateString([], {month:"short",day:"numeric",year:"numeric"})}</span></p></div><ArrowUpRight size={16} className="shrink-0 text-slate-400"/></Link>):<div className="p-8 text-center"><FileText className="mx-auto text-slate-300" size={30}/><p className="mt-3 font-semibold text-[#102a43]">No study materials yet</p><p className="mt-1 text-sm text-slate-500">Upload your first document to begin.</p></div>}</div></section>
    </div>
  );
}
function Quick({href,icon:Icon,label,tone="surface"}:{href:string;icon:typeof Upload;label:string;tone?:string}){return <Link href={href} className={`quick-action flex min-h-24 flex-col justify-between rounded-2xl p-4 ${tone}`}><Icon size={21}/><span className="mt-3 text-left text-sm font-semibold">{label}</span></Link>}
