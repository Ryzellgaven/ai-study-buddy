"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, Bot, BookOpen, ChevronLeft, FileText, GraduationCap, Home, Layers3, LogOut, Menu, Moon, Settings, User, ClipboardCheck, CalendarDays, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const desktop = [
  ["/dashboard","Home",Home],[ "/documents","My Documents",FileText],[ "/assistant","AI Assistant",Bot],[ "/quiz","Quiz",ClipboardCheck],[ "/flashcards","Flashcards",Layers3],[ "/reviewer","Study Reviewer",BookOpen],[ "/planner","Study Planner",CalendarDays],[ "/progress","Progress",BarChart3],[ "/profile","Profile",User],[ "/settings","Settings",Settings],
] as const;
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed,setCollapsed] = useState(false);
  const [mobileNavOpen,setMobileNavOpen] = useState(false);
  const [dark,setDark] = useState(false);
  const [profileName,setProfileName]=useState("Student"); const [avatar,setAvatar]=useState("");
  useEffect(()=>{
    const savedDark=localStorage.getItem("ai-study-buddy-dark-mode")==="true";
    setDark(savedDark);
    document.documentElement.classList.toggle("dark",savedDark);
  },[]);
  useEffect(()=>{
    let active=true;
    async function loadProfile(){
      if(!process.env.NEXT_PUBLIC_SUPABASE_URL)return;
      const supabase=createClient();
      const {data:{session}}=await supabase.auth.getSession();
      if(!session||!active)return;
      const user=session.user;
      const {data}=await supabase.from("profiles").select("full_name,avatar_url").eq("id",user.id).maybeSingle();
      if(active){setProfileName(data?.full_name||user.user_metadata?.full_name||"Student");setAvatar(data?.avatar_url||"")}
    }
    loadProfile();
    const supabase=createClient();
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event)=>{
      if(event==="SIGNED_OUT")router.replace("/login");
    });
    const handleUpdate=(event:Event)=>{
      const detail=(event as CustomEvent<{fullName?:string;avatarUrl?:string}>).detail;
      if(detail?.fullName)setProfileName(detail.fullName);
      if(detail?.avatarUrl)setAvatar(detail.avatarUrl);
    };
    window.addEventListener("profile-updated",handleUpdate);
    return()=>{active=false;window.removeEventListener("profile-updated",handleUpdate);subscription.unsubscribe()};
  },[router]);
  const toggleDark = () => {
    const nextDark=!dark;
    setDark(nextDark);
    document.documentElement.classList.toggle("dark",nextDark);
    localStorage.setItem("ai-study-buddy-dark-mode",String(nextDark));
  };
  async function logout(){if(process.env.NEXT_PUBLIC_SUPABASE_URL){await createClient().auth.signOut()}window.location.href="/";}
  return (
    <div className={dark ? "dark" : ""}>
      {mobileNavOpen && <button type="button" aria-label="Close navigation" className="fixed inset-0 z-[39] bg-slate-950/55 md:hidden" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`app-sidebar fixed bottom-0 left-0 top-0 z-40 h-[100dvh] w-[82vw] max-w-[300px] flex-col border-r border-slate-200 bg-white opacity-100 shadow-2xl transition-transform duration-300 ${mobileNavOpen ? "flex translate-x-0" : "-translate-x-full"} md:flex md:w-[235px] md:max-w-none md:translate-x-0 md:flex-col md:shadow-none ${collapsed ? "md:w-[78px]" : "md:w-[235px]"}`}>
        <div className="flex h-16 items-center justify-between px-4"><Link href="/dashboard" onClick={() => setMobileNavOpen(false)} className="flex items-center gap-2 overflow-hidden"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#102a43] text-white"><GraduationCap size={20}/></span>{!collapsed && <span className="whitespace-nowrap text-sm font-bold text-[#102a43]">AI Study Buddy</span>}</Link>{!collapsed && <button onClick={()=>setCollapsed(true)} className="hidden text-slate-400 md:block" aria-label="Collapse sidebar"><ChevronLeft size={18}/></button>}<button onClick={()=>setMobileNavOpen(false)} className="text-slate-400 md:hidden" aria-label="Close sidebar"><X size={20}/></button></div>
        {collapsed && <button onClick={()=>setCollapsed(false)} className="mx-auto mt-2 hidden h-8 w-8 place-items-center rounded-lg border text-slate-500 md:grid" aria-label="Expand sidebar"><ChevronLeft className="rotate-180" size={16}/></button>}
        <nav className="mt-5 min-h-0 flex-1 space-y-1 overflow-y-auto px-3">{desktop.map(([href,label,Icon]) => <Link key={href} href={href} onClick={() => setMobileNavOpen(false)} title={collapsed?label:undefined} className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${pathname===href ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}><Icon size={18}/><span className={collapsed ? "md:hidden" : ""}>{label}</span></Link>)}</nav>
        <div className="shrink-0 border-t border-slate-100 p-3"><Link href="/profile" className="mb-2 flex items-center gap-3 rounded-xl px-2 py-2">{avatar?<img src={avatar} alt="" className="h-9 w-9 rounded-full object-cover"/>:<span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-bold text-white">{profileName.charAt(0).toUpperCase()}</span>}{!collapsed&&<div className="min-w-0"><p className="truncate text-sm font-semibold text-[#102a43]">{profileName}</p><p className="text-xs text-slate-400">My account</p></div>}</Link><button onClick={toggleDark} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-slate-600 transition hover:bg-slate-50"><Moon size={18}/>{!collapsed && "Dark mode"}</button><button onClick={logout} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-slate-600 transition hover:bg-red-50 hover:text-red-600"><LogOut size={18}/>{!collapsed && "Sign out"}</button></div>
      </aside>
      <header className="fixed left-0 right-0 top-0 z-30 flex h-14 items-center border-b border-slate-200 bg-white px-4 md:hidden">
        <button type="button" onClick={() => { setCollapsed(false); setMobileNavOpen(true); }} className="grid h-9 w-9 place-items-center rounded-xl text-slate-600" aria-label="Open navigation"><Menu size={21}/></button>
        <Link href="/dashboard" className="ml-2 flex items-center gap-2 font-bold text-[#102a43]"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#102a43] text-white"><GraduationCap size={17}/></span>AI Study Buddy</Link>
      </header>
      <main className={`app-content min-h-screen pt-14 transition-all md:pt-0 ${collapsed ? "md:ml-[78px]" : "md:ml-[235px]"}`}>{children}</main>
    </div>
  );
}
