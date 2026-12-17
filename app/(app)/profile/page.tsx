"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export default function ProfilePage() {
  const input = useRef<HTMLInputElement>(null);
  const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false);
  const [email,setEmail]=useState(""); const [fullName,setFullName]=useState(""); const [username,setUsername]=useState("");
  const [course,setCourse]=useState("BSIT"); const [year,setYear]=useState("1st Year"); const [avatar,setAvatar]=useState("");

  useEffect(()=>{let active=true;(async()=>{try{if(!process.env.NEXT_PUBLIC_SUPABASE_URL)return;const supabase=createClient();const {data:{user}}=await supabase.auth.getUser();if(!user||!active)return;setEmail(user.email||"");const {data}=await supabase.from("profiles").select("full_name,username,course,year_level,avatar_url").eq("id",user.id).maybeSingle();if(data&&active){setFullName(data.full_name||user.user_metadata?.full_name||"");setUsername(data.username||user.user_metadata?.username||"");setCourse(data.course||user.user_metadata?.course||"BSIT");setYear(data.year_level||user.user_metadata?.year_level||"1st Year");setAvatar(data.avatar_url||"");}}finally{if(active)setLoading(false)}})();return()=>{active=false}},[]);

  async function uploadAvatar(file:File){
    if(!process.env.NEXT_PUBLIC_SUPABASE_URL){toast.error("Supabase is not configured.");return;}
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)){toast.error("Choose a JPG, PNG, or WebP image.");return;}
    if(file.size>3*1024*1024){toast.error("Profile photos must be smaller than 3 MB.");return;}
    setSaving(true);
    try{const supabase=createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error("Please log in again.");const path=`${user.id}/avatar-${Date.now()}.${file.name.split(".").pop()?.toLowerCase()||"jpg"}`;const {error:uploadError}=await supabase.storage.from("avatars").upload(path,file,{upsert:true,cacheControl:"3600"});if(uploadError)throw uploadError;const {data}=supabase.storage.from("avatars").getPublicUrl(path);const {error}=await supabase.from("profiles").upsert({id:user.id,full_name:fullName.trim(),username:username.trim(),course,year_level:year,avatar_url:data.publicUrl},{onConflict:"id"});if(error)throw error;await supabase.auth.updateUser({data:{avatar_url:data.publicUrl,full_name:fullName.trim(),username:username.trim(),course,year_level:year}});setAvatar(data.publicUrl);window.dispatchEvent(new CustomEvent("profile-updated",{detail:{fullName,avatarUrl:data.publicUrl}}));toast.success("Profile photo updated");}catch(error){toast.error(error instanceof Error?error.message:"Profile photo upload failed.");}finally{setSaving(false)}
  }

  async function save(){
    if(!process.env.NEXT_PUBLIC_SUPABASE_URL){toast.success("Profile saved locally");return;}
    const nextName = fullName.trim();
    const nextUsername = username.trim();
    if(!nextName){toast.error("Full name is required.");return;}
    if(!nextUsername){toast.error("Username is required.");return;}
    setSaving(true);
    try{
      const supabase=createClient();
      const {data:{user}}=await supabase.auth.getUser();
      if(!user)throw new Error("Please log in again.");
      const {data:saved,error}=await supabase.from("profiles").upsert({
        id:user.id,
        full_name:nextName,
        username:nextUsername,
        course,
        year_level:year,
        avatar_url:avatar||null,
      },{onConflict:"id"}).select("full_name,username,course,year_level,avatar_url").maybeSingle();
      if(error)throw error;
      if(!saved)throw new Error("The profile could not be saved or verified.");
      const {error:metadataError}=await supabase.auth.updateUser({data:{
        full_name:saved.full_name,
        username:saved.username,
        course:saved.course,
        year_level:saved.year_level,
        avatar_url:saved.avatar_url,
      }});
      if(metadataError)throw metadataError;
      setFullName(saved.full_name||nextName);
      setUsername(saved.username||nextUsername);
      setCourse(course);
      setYear(year);
      if(saved.avatar_url)setAvatar(saved.avatar_url);
      window.dispatchEvent(new CustomEvent("profile-updated",{detail:{
        fullName:saved.full_name,
        avatarUrl:saved.avatar_url||"",
      }}));
      toast.success("Profile saved");
    }catch(error){
      toast.error(error instanceof Error?error.message:"Could not save profile.");
    }finally{
      setSaving(false);
    }
  }

  if(loading)return <div className="p-5 md:p-8"><div className="h-8 w-40 animate-pulse rounded-lg bg-slate-200"/><div className="mt-7 h-72 animate-pulse rounded-3xl bg-slate-100"/></div>;
  return (
    <div className="p-5 md:p-8">
      <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Personal learning space</p><h1 className="mt-1 text-2xl font-bold text-[#102a43] md:text-3xl">My Profile</h1></header>
      <div className="glass-panel mt-7 max-w-2xl rounded-3xl p-5 md:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <button onClick={()=>input.current?.click()} className="group relative mx-auto h-28 w-28 overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-blue-600 to-violet-600 shadow-xl sm:mx-0" aria-label="Change profile photo">
            {avatar?<img src={avatar} alt="Profile" className="h-full w-full object-cover"/>:<span className="grid h-full w-full place-items-center text-3xl font-bold text-white">{fullName.trim().charAt(0).toUpperCase()||"S"}</span>}
            <span className="absolute inset-0 grid place-items-center bg-[#102a43]/70 text-white opacity-0 transition group-hover:opacity-100"><Camera size={22}/></span>
          </button>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e)=>e.target.files?.[0]&&uploadAvatar(e.target.files[0])}/>
          <div className="text-center sm:text-left"><h2 className="text-xl font-bold text-[#102a43]">{fullName||"Student"}</h2><p className="mt-1 text-sm text-slate-500">{email||"Email not available"}</p><p className="mt-2 text-xs font-semibold text-blue-600">{course} · {year}</p></div>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-[#102a43]">Full name<input value={fullName} onChange={(e)=>setFullName(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-blue-400"/></label>
          <label className="text-sm font-semibold text-[#102a43]">Username<input value={username} onChange={(e)=>setUsername(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-blue-400"/></label>
          <label className="text-sm font-semibold text-[#102a43]">Course<select value={course} onChange={(e)=>setCourse(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3"><option>BSIT</option><option>BSEd</option><option>BSCS</option><option>BSBA</option><option>Other</option></select></label>
          <label className="text-sm font-semibold text-[#102a43]">Year level<select value={year} onChange={(e)=>setYear(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3"><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option><option>5th Year</option></select></label>
        </div>
        <button onClick={save} disabled={saving} className="mt-6 flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[#102a43] to-blue-700 px-5 font-semibold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 disabled:opacity-60">{saving?<Loader2 className="animate-spin" size={18}/>:<Save size={18}/>}Save changes</button>
      </div>
    </div>
  );
}
