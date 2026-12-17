"use client";

import { useEffect, useState } from "react";

export default function SettingsPage() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(localStorage.getItem("ai-study-buddy-dark-mode") === "true");
  }, []);

  function toggleDark(enabled: boolean) {
    setDark(enabled);
    document.documentElement.classList.toggle("dark", enabled);
    localStorage.setItem("ai-study-buddy-dark-mode", String(enabled));
  }

  return (
    <div className="p-5 md:p-8">
      <h1 className="text-2xl font-bold text-[#102a43]">Settings</h1>
      <div className="surface mt-7 max-w-xl rounded-2xl divide-y divide-slate-100">
        <label className="flex items-center justify-between p-5">
          <div>
            <p className="font-semibold text-[#102a43]">Dark mode</p>
            <p className="mt-1 text-sm text-slate-500">Use a darker application theme.</p>
          </div>
          <input type="checkbox" checked={dark} onChange={(event) => toggleDark(event.target.checked)} />
        </label>
        <div className="p-5">
          <p className="font-semibold text-[#102a43]">Notifications</p>
          <p className="mt-1 text-sm text-slate-500">Study reminders and quiz updates.</p>
        </div>
      </div>
    </div>
  );
}
