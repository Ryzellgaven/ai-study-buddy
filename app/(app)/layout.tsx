"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, Bot, BookOpen, ChevronLeft, FileText, GraduationCap, Home, Layers3, LogOut, Moon, Settings, User, ClipboardCheck, CalendarDays, Ellipsis } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const desktop = [
  ["/dashboard","Home",Home],[ "/documents","My Documents",FileText],[ "/assistant","AI Assistant",Bot],[ "/quiz","Quiz",ClipboardCheck],[ "/flashcards","Flashcards",Layers3],[ "/reviewer","Study Reviewer",BookOpen],[ "/planner","Study Planner",CalendarDays],[ "/progress","Progress",BarChart3],[ "/profile","Profile",User],[ "/settings","Settings",Settings],
] as const;
const mobile = [["/dashboard","Home",Home],[ "/documents","My Files",FileText],[ "/assistant","AI Assistant",Bot],[ "/quiz","Quiz",ClipboardCheck]] as const;
const mobileMore = [["/flashcards","Flashcards",Layers3],[ "/reviewer","Study Reviewer",BookOpen],[ "/planner","Study Planner",CalendarDays],[ "/progress","Progress",BarChart3],[ "/profile","Profile",User],[ "/settings","Settings",Settings]] as const;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed,setCollapsed] = useState(false);
  const [mobileMoreOpen,setMobileMoreOpen] = useState(false);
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
      <aside className={`app-sidebar fixed bottom-0 left-0 top-0 z-40 hidden border-r border-slate-200 transition-all md:flex md:flex-col ${collapsed ? "w-[78px]" : "w-[235px]"}`}>
        <div className="flex h-16 items-center justify-between px-4"><Link href="/dashboard" className="flex items-center gap-2 overflow-hidden"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#102a43] text-white"><GraduationCap size={20}/></span>{!collapsed && <span className="whitespace-nowrap text-sm font-bold text-[#102a43]">AI Study Buddy</span>}</Link>{!collapsed && <button onClick={()=>setCollapsed(true)} className="text-slate-400" aria-label="Collapse sidebar"><ChevronLeft size={18}/></button>}</div>
        {collapsed && <button onClick={()=>setCollapsed(false)} className="mx-auto mt-2 grid h-8 w-8 place-items-center rounded-lg border text-slate-500" aria-label="Expand sidebar"><ChevronLeft className="rotate-180" size={16}/></button>}
        <nav className="mt-5 flex-1 space-y-1 px-3">{desktop.map(([href,label,Icon]) => <Link key={href} href={href} title={collapsed?label:undefined} className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${pathname===href ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}><Icon size={18}/>{!collapsed && <span>{label}</span>}</Link>)}</nav>
        <div className="border-t border-slate-100 p-3"><Link href="/profile" className="mb-2 flex items-center gap-3 rounded-xl px-2 py-2">{avatar?<img src={avatar} alt="" className="h-9 w-9 rounded-full object-cover"/>:<span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-bold text-white">{profileName.charAt(0).toUpperCase()}</span>}{!collapsed&&<div className="min-w-0"><p className="truncate text-sm font-semibold text-[#102a43]">{profileName}</p><p className="text-xs text-slate-400">My account</p></div>}</Link><button onClick={toggleDark} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-slate-600 transition hover:bg-slate-50"><Moon size={18}/>{!collapsed && "Dark mode"}</button><button onClick={logout} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-slate-600 transition hover:bg-red-50 hover:text-red-600"><LogOut size={18}/>{!collapsed && "Sign out"}</button></div>
      </aside>
      <main className={`app-content min-h-screen transition-all md:pb-0 pb-[72px] ${collapsed ? "md:ml-[78px]" : "md:ml-[235px]"}`}>{children}</main>
      {mobileMoreOpen && (
        <div className="fixed inset-0 z-[55] md:hidden" onClick={() => setMobileMoreOpen(false)}>
          <div className="absolute inset-0 bg-slate-950/20 backdrop-blur-[2px]" />
          <div className="absolute bottom-[68px] left-3 right-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="grid grid-cols-2 gap-1">
              {mobileMore.map(([href,label,Icon]) => (
                <Link key={href} href={href} onClick={() => setMobileMoreOpen(false)} className={`flex min-h-14 items-center gap-3 rounded-xl px-3 text-sm font-semibold ${pathname===href?"bg-blue-50 text-blue-700":"text-slate-600"}`}>
                  <Icon size={19} /><span>{label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
      <nav className="fixed bottom-0 left-0 right-0 z-50 grid h-[68px] grid-cols-5 border-t border-slate-200 bg-white px-1 pb-[env(safe-area-inset-bottom)] md:hidden">
        {mobile.map(([href,label,Icon]) => <Link key={href} href={href} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${pathname===href?"text-blue-600":"text-slate-500"}`}><Icon size={20}/><span>{label}</span></Link>)}
        <button type="button" onClick={() => setMobileMoreOpen((open) => !open)} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${mobileMoreOpen?"text-blue-600":"text-slate-500"}`} aria-expanded={mobileMoreOpen} aria-label="More navigation"><Ellipsis size={20}/><span>More</span></button>
      </nav>
    </div>
  );
}
