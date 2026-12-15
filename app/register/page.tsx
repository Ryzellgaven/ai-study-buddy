"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, Loader2 } from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
 const router=useRouter();const [loading,setLoading]=useState(false);const [error,setError]=useState("");
 async function submit(e:React.FormEvent<HTMLFormElement>) {e.preventDefault();setLoading(true);setError("");const fd=new FormData(e.currentTarget);if(fd.get("password")!==fd.get("confirm")){setError("Passwords do not match.");setLoading(false);return;}try{if(!process.env.NEXT_PUBLIC_SUPABASE_URL){router.push("/dashboard");return;}const supabase=createClient();const {error}=await supabase.auth.signUp({email:String(fd.get("email")),password:String(fd.get("password")),options:{data:{full_name:fd.get("name"),username:fd.get("username"),course:fd.get("course"),year_level:fd.get("year")}}});if(error)throw error;router.push("/dashboard");}catch(e){setError(e instanceof Error?e.message:"Registration failed.");}finally{setLoading(false);}
 }
 return (
  <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-5">
   <div className="futuristic-orb -left-28 top-10"/>
   <div className="futuristic-orb -right-32 bottom-0"/>
   <form onSubmit={submit} className="glass-panel relative w-full max-w-md rounded-3xl p-6 md:p-8">
    <Link href="/" className="mb-8 flex items-center gap-2 font-bold text-[#102a43]"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-200"><GraduationCap size={22}/></span><span>AI Study Buddy</span></Link>
    <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">New learner profile</p>
    <h1 className="mt-2 text-3xl font-bold text-[#102a43]">Create your account</h1>
    <p className="mt-2 text-sm text-slate-500">Your name starts the journey. Add the details that personalize your learning space.</p>
    {error&&<p className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="mt-6 grid gap-4 sm:grid-cols-2">
     <label className="text-sm font-semibold">Full name<input name="name" required autoComplete="name" placeholder="Juan Dela Cruz" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white/80 px-3 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"/></label>
     <label className="text-sm font-semibold">Username<input name="username" required autoComplete="username" placeholder="juan.study" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white/80 px-3 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"/></label>
    </div>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
     <label className="text-sm font-semibold">Course<select name="course" required defaultValue="BSIT" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white/80 px-3"><option>BSIT</option><option>BSEd</option><option>BSCS</option><option>BSBA</option><option>Other</option></select></label>
     <label className="text-sm font-semibold">Year level<select name="year" required defaultValue="1st Year" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white/80 px-3"><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option><option>5th Year</option></select></label>
    </div>
    <label className="mt-4 block text-sm font-semibold">Email<input name="email" type="email" required autoComplete="email" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white/80 px-3 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"/></label>
    <label className="mt-4 block text-sm font-semibold">Password<input name="password" type="password" minLength={8} required autoComplete="new-password" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white/80 px-3 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"/></label>
    <label className="mt-4 block text-sm font-semibold">Confirm password<input name="confirm" type="password" required autoComplete="new-password" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white/80 px-3 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"/></label>
    <button disabled={loading} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#102a43] to-blue-700 font-semibold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:shadow-xl">{loading&&<Loader2 className="animate-spin" size={18}/>}Create account</button>
    <p className="mt-5 text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="font-semibold text-blue-600">Log in</Link></p>
   </form>
  </main>
 );
}
