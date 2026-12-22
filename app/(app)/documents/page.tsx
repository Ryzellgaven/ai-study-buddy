"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, FileText, Loader2, Search, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

type DocumentRecord = {
  id: string;
  name: string;
  file_type: string | null;
  file_size: number;
  status: string;
  created_at: string;
};

function documentTypeLabel(fileName: string, fileType: string | null) {
  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith(".pdf") || fileType?.includes("pdf")) return "PDF";
  if (lowerName.endsWith(".docx") || fileType?.includes("wordprocessingml")) return "DOCX";
  if (lowerName.endsWith(".pptx") || fileType?.includes("presentationml")) return "PPTX";
  if (lowerName.endsWith(".txt") || fileType?.startsWith("text/")) return "TXT";
  const extension = fileName.split(".").pop();
  return extension && extension !== fileName ? extension.toUpperCase() : "Document";
}

export default function DocumentsPage() {
  const input = useRef<HTMLInputElement>(null);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [result,setResult] = useState<any>(null);
  const [search,setSearch] = useState("");
  const [files,setFiles] = useState<DocumentRecord[]>([]);
  const [userId,setUserId] = useState("");
  const [hydrated,setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    try {
      const cached = JSON.parse(localStorage.getItem("ai-study-buddy-documents:last") || "[]") as DocumentRecord[];
      if (Array.isArray(cached) && cached.length) setFiles(cached);
    } catch {}
    (async () => {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        if (active) { setLoading(false); setHydrated(true); }
        return;
      }
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (active) { setLoading(false); setHydrated(true); }
        return;
      }
      if (active) setUserId(user.id);
      try {
        const userCache = JSON.parse(localStorage.getItem(`ai-study-buddy-documents:${user.id}`) || "[]") as DocumentRecord[];
        if (active && Array.isArray(userCache) && userCache.length) setFiles(userCache);
      } catch {}
      const { data, error } = await supabase
        .from("documents")
        .select("id,name,file_type,file_size,status,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) toast.error(error.message);
      else if (active) setFiles(data || []);
      if (active) { setLoading(false); setHydrated(true); }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("ai-study-buddy-documents:last", JSON.stringify(files));
      if (userId) localStorage.setItem(`ai-study-buddy-documents:${userId}`, JSON.stringify(files));
    } catch {}
  }, [files, hydrated, userId]);

  async function upload(file: File) {
    if (!/\.(pdf|docx|pptx|txt)$/i.test(file.name)) {
      toast.error("Allowed formats: PDF, DOCX, PPTX, and TXT.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("Files must be 25 MB or smaller.");
      return;
    }
    setBusy(true); setResult(null);
    try {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL) throw new Error("Supabase is not configured.");
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Please log in again.");
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please log in again.");
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${user.id}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("documents").upload(storagePath, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });
      if (uploadError) throw new Error(`File storage failed: ${uploadError.message}`);
      const res=await fetch("/api/process",{
        method:"POST",
        body:JSON.stringify({ name:file.name, mime:file.type, size:file.size, storagePath }),
        headers:{ Authorization:`Bearer ${session.access_token}`, "Content-Type":"application/json" },
      });
      const contentType = res.headers.get("content-type") || "";
      let data: Record<string, unknown>;
      if (!contentType.includes("application/json")) {
        const responseText = await res.text();
        throw new Error(responseText.trim() || `The server returned an invalid response (${res.status}).`);
      }
      data = await res.json().catch(() => ({ error: "The server returned an invalid response." }));
      if(!res.ok) throw new Error(typeof data.error === "string" ? data.error : "Processing failed.");
      setResult(data);
      const { data: saved } = await supabase
        .from("documents")
        .select("id,name,file_type,file_size,status,created_at")
        .eq("id", data.documentId as string)
        .single();
      if (saved) setFiles(prev=>[saved,...prev.filter(item=>item.id!==saved.id)]);
      toast.success(data.data ? "Document uploaded and analyzed successfully" : data.warning ? "Document uploaded; " + String(data.warning) : "Document uploaded successfully");
    } catch(e){toast.error(e instanceof Error?e.message:"Processing failed.");} finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function removeDocument(file: DocumentRecord) {
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Please log in again.");
      const response = await fetch(`/api/process?documentId=${encodeURIComponent(file.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await response.json().catch(() => ({ error: "Could not delete the document." }));
      if (!response.ok) throw new Error(data.error || "Could not delete the document.");
      setFiles(prev => prev.filter(item => item.id !== file.id));
      toast.success("Document deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the document.");
    }
  }

  async function markReviewed(file: DocumentRecord) {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please log in again.");
      const { error } = await supabase
        .from("documents")
        .update({ status: "reviewed" })
        .eq("id", file.id)
        .eq("user_id", user.id);
      if (error) throw error;
      setFiles((current) => current.map((item) => item.id === file.id
        ? { ...item, status: "reviewed" }
        : item));
      toast.success("Document marked as fully reviewed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the document.");
    }
  }

  const visibleFiles = files.filter(file => file.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-5 md:p-8">
      <header><h1 className="text-2xl font-bold text-[#102a43]">My Documents</h1><p className="mt-1 text-sm text-slate-500">Upload and manage your learning materials.</p></header>
      <div onClick={()=>input.current?.click()} onDragOver={(e)=>e.preventDefault()} onDrop={(e)=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)upload(f)}} className="mt-6 cursor-pointer rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-8 text-center transition hover:border-blue-400">
        <input ref={input} type="file" accept=".pdf,.docx,.pptx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain" className="hidden" onChange={(e)=>{const file=e.target.files?.[0];if(file)upload(file)}}/>
        {busy?<><Loader2 className="mx-auto animate-spin text-blue-600" size={30}/><p className="mt-3 font-semibold text-[#102a43]">Extracting and analyzing document...</p></>:<><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-blue-600 shadow-sm"><UploadCloud size={23}/></span><p className="mt-3 font-semibold text-[#102a43]">Drop a document here or click to browse</p><p className="mt-1 text-xs text-slate-500">PDF, DOCX, PPTX or TXT · Maximum 25 MB</p></>}
      </div>
      {result&&<section className="surface mt-5 rounded-2xl p-5"><div className={`flex items-center gap-2 ${result.data?"text-emerald-600":"text-amber-700"}`}><CheckCircle2 size={18}/><h2 className="font-bold">{result.data?"Analysis complete":"Document uploaded"}</h2></div>{result.warning&&<p className="mt-2 text-sm text-amber-700">{result.warning}</p>} {!result.data&&<p className="mt-2 text-sm text-slate-600">AI analysis is not available yet. The original file and extracted text are saved.</p>}{result.data&&<div className="mt-4 grid gap-4 md:grid-cols-2"><div><h3 className="text-sm font-bold">Document Overview</h3><p className="mt-2 text-sm leading-6 text-slate-600">{result.data.overview}</p></div><div><h3 className="text-sm font-bold">Beginner-Friendly Explanation</h3><p className="mt-2 text-sm leading-6 text-slate-600">{result.data.simpleExplanation}</p></div></div>}</section>}
      <div className="mt-7 flex items-center gap-3"><div className="relative flex-1"><Search className="absolute left-3 top-2.5 text-slate-400" size={17}/><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search documents" className="surface h-10 w-full rounded-xl pl-10 pr-3 text-sm outline-none focus:border-blue-300"/></div></div>
      <div className="document-list mt-4 overflow-hidden rounded-2xl border border-slate-200">
        {loading?<div className="p-8 text-center text-sm text-slate-500">Loading documents...</div>:visibleFiles.length?visibleFiles.map((file)=><div key={file.id} className="document-row flex items-center gap-3 border-b border-slate-100 px-4 py-4 last:border-0"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><FileText size={18}/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-[#102a43]" title={file.name}>{file.name}</p><p className="mt-1 flex items-center gap-2 text-xs"><span className="document-type rounded-md px-2 py-0.5 font-bold">{documentTypeLabel(file.name,file.file_type)}</span><span>{(file.file_size/1048576).toFixed(1)} MB</span><span className="hidden sm:inline">·</span><span className="hidden sm:inline">{new Date(file.created_at).toLocaleDateString([], {month:"short",day:"numeric",year:"numeric"})}</span></p></div><div className="flex shrink-0 items-center gap-2">{file.status==="reviewed"?<Link href="/quiz" className="flex h-9 items-center rounded-lg bg-emerald-50 px-3 text-xs font-bold text-emerald-700"><CheckCircle2 className="mr-1.5" size={14}/><span className="hidden sm:inline">Create quiz</span></Link>:<button onClick={()=>markReviewed(file)} className="flex h-9 items-center rounded-lg border border-blue-200 bg-white px-3 text-xs font-bold text-blue-700 hover:bg-blue-50"><CheckCircle2 className="mr-1.5" size={14}/><span className="hidden sm:inline">Mark reviewed</span></button>}<button onClick={()=>removeDocument(file)} className="text-slate-400 hover:text-red-500" aria-label={`Delete ${file.name}`}><Trash2 size={17}/></button></div></div>):<div className="p-8 text-center"><FileText className="mx-auto text-slate-300" size={30}/><p className="mt-3 font-semibold text-[#102a43]">{search?"No matching documents":"No study materials yet"}</p><p className="mt-1 text-sm text-slate-500">{search?"Try another search.":"Upload your first document to begin."}</p></div>}
      </div>
    </div>
  );
}
