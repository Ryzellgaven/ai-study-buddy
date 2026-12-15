"use client";

import { useRef, useState } from "react";
import { CheckCircle2, FileText, Loader2, Search, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";

export default function DocumentsPage() {
  const input = useRef<HTMLInputElement>(null);
  const [busy,setBusy] = useState(false);
  const [result,setResult] = useState<any>(null);
  const [files,setFiles] = useState([{name:"Cell Biology Notes.pdf",type:"PDF",size:"2.4 MB",date:"Today"},{name:"World History.docx",type:"DOCX",size:"1.1 MB",date:"Yesterday"}]);

  async function upload(file: File) {
    setBusy(true); setResult(null);
    const form = new FormData(); form.append("file",file);
    try {
      const res=await fetch("/api/process",{method:"POST",body:form});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error||"Processing failed.");
      setResult(data); setFiles(prev=>[{name:file.name,type:file.name.split(".").pop()?.toUpperCase()||"FILE",size:`${(file.size/1048576).toFixed(1)} MB`,date:"Just now"},...prev]);
      toast.success("Document analyzed successfully");
    } catch(e){toast.error(e instanceof Error?e.message:"Processing failed.");} finally {setBusy(false);}
  }
  return (
    <div className="p-5 md:p-8">
      <header><h1 className="text-2xl font-bold text-[#102a43]">My Documents</h1><p className="mt-1 text-sm text-slate-500">Upload and manage your learning materials.</p></header>
      <div onClick={()=>input.current?.click()} onDragOver={(e)=>e.preventDefault()} onDrop={(e)=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)upload(f)}} className="mt-6 cursor-pointer rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-8 text-center transition hover:border-blue-400">
        <input ref={input} type="file" accept=".pdf,.docx,.pptx,.txt" className="hidden" onChange={(e)=>e.target.files?.[0]&&upload(e.target.files[0])}/>
        {busy?<><Loader2 className="mx-auto animate-spin text-blue-600" size={30}/><p className="mt-3 font-semibold text-[#102a43]">Extracting and analyzing document...</p></>:<><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-blue-600 shadow-sm"><UploadCloud size={23}/></span><p className="mt-3 font-semibold text-[#102a43]">Drop a document here or click to browse</p><p className="mt-1 text-xs text-slate-500">PDF, DOCX, PPTX or TXT · Maximum 25 MB</p></>}
      </div>
      {result&&<section className="surface mt-5 rounded-2xl p-5"><div className="flex items-center gap-2 text-emerald-600"><CheckCircle2 size={18}/><h2 className="font-bold">Analysis complete</h2></div>{result.warning&&<p className="mt-2 text-sm text-amber-700">{result.warning}</p>}<div className="mt-4 grid gap-4 md:grid-cols-2"><div><h3 className="text-sm font-bold">Document Overview</h3><p className="mt-2 text-sm leading-6 text-slate-600">{result.data?.overview}</p></div><div><h3 className="text-sm font-bold">Beginner-Friendly Explanation</h3><p className="mt-2 text-sm leading-6 text-slate-600">{result.data?.simpleExplanation}</p></div></div></section>}
      <div className="mt-7 flex items-center gap-3"><div className="relative flex-1"><Search className="absolute left-3 top-2.5 text-slate-400" size={17}/><input placeholder="Search documents" className="surface h-10 w-full rounded-xl pl-10 pr-3 text-sm outline-none focus:border-blue-300"/></div></div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">{files.map((f,i)=><div key={`${f.name}-${i}`} className="flex items-center gap-3 border-b border-slate-100 px-4 py-4 last:border-0"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600"><FileText size={18}/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-[#102a43]">{f.name}</p><p className="mt-1 text-xs text-slate-400">{f.type} · {f.size} · {f.date}</p></div><button onClick={()=>setFiles(prev=>prev.filter((_,j)=>j!==i))} className="text-slate-400 hover:text-red-500" aria-label="Delete document"><Trash2 size={17}/></button></div>)}</div>
    </div>
  );
}
