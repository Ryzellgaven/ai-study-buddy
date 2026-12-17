"use client";

import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { BellRing, CalendarDays, Check, Clock3, Plus, Trash2, Volume2 } from "lucide-react";
import { toast } from "sonner";

type StudyTask = {
  id: string;
  name: string;
  date: string;
  time: string;
  done: boolean;
  notificationId?: number;
};

const STORAGE_KEY = "ai-study-buddy-study-tasks";
const EXAM_KEY = "ai-study-buddy-exam-date";

function scheduleValue(task: StudyTask) {
  return new Date(`${task.date}T${task.time}:00`).getTime();
}

export default function PlannerPage() {
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [examDate, setExamDate] = useState("");
  const [notificationPermission, setNotificationPermission] = useState("default");
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    setDate(new Date(now.getTime() - offset).toISOString().slice(0, 10));
    try {
      const savedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as StudyTask[];
      setTasks(savedTasks);
    } catch {
      setTasks([]);
    }
    setExamDate(localStorage.getItem(EXAM_KEY) || "");
    if ("Notification" in window) setNotificationPermission(Notification.permission);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let cancelled = false;
    (async () => {
      const permission = await LocalNotifications.requestPermissions();
      if (cancelled || permission.display !== "granted") return;
      await createNativeAlarmChannel();
      const futureTasks = tasks.filter((task) => !task.done && scheduleValue(task) > Date.now());
      if (!futureTasks.length) return;
      await LocalNotifications.schedule({
        notifications: futureTasks.map((task) => ({
          id: task.notificationId || notificationIdForTask(task.id),
          title: "AI Study Buddy",
          body: `It is time to: ${task.name}`,
          schedule: { at: new Date(scheduleValue(task)), allowWhileIdle: true },
          channelId: "study-alarms",
          sound: "default",
        })),
      });
    })();
    return () => { cancelled = true; };
  }, [tasks]);

  useEffect(() => {
    const checkAlarms = () => {
      const now = Date.now();
      tasks.forEach((task) => {
        if (task.done || task.time === "") return;
        const alarmTime = scheduleValue(task);
        if (!Number.isFinite(alarmTime) || now < alarmTime || now - alarmTime > 60 * 1000) return;

        const firedKey = `ai-study-buddy-fired-${task.id}-${task.date}-${task.time}`;
        if (sessionStorage.getItem(firedKey)) return;
        sessionStorage.setItem(firedKey, "true");
        ringAlarm(task.name);
      });
    };
    checkAlarms();
    const interval = window.setInterval(checkAlarms, 1000);
    return () => window.clearInterval(interval);
  }, [tasks]);

  function playChime() {
    try {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const context = audioRef.current || new AudioContextClass();
      audioRef.current = context;
      const start = context.currentTime;
      [660, 880, 990].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start + index * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.22, start + index * 0.18 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + index * 0.18 + 0.35);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start + index * 0.18);
        oscillator.stop(start + index * 0.18 + 0.36);
      });
    } catch {
      // Browsers can block audio until the user interacts with the page.
    }
  }

  function ringAlarm(taskName: string) {
    playChime();
    if ("vibrate" in navigator) navigator.vibrate([300, 150, 300, 150, 500]);
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Study reminder", {
        body: `It is time to: ${taskName}`,
        icon: "/favicon.ico",
      });
    }
    toast.warning(`Study alarm: ${taskName}`, { duration: 10000 });
  }

  async function enableNotifications() {
    if (Capacitor.isNativePlatform()) {
      const permission = await LocalNotifications.requestPermissions();
      setNotificationPermission(permission.display);
      if (permission.display === "granted") {
        await createNativeAlarmChannel();
        toast.success("Study notifications enabled");
      } else {
        toast.error("Notification permission was not granted.");
      }
      return;
    }
    if (!("Notification" in window)) {
      toast.error("Browser notifications are not supported here.");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    if (permission === "granted") toast.success("Study notifications enabled");
    else toast.error("Notification permission was not granted.");
  }

  async function createNativeAlarmChannel() {
    await LocalNotifications.createChannel({
      id: "study-alarms",
      name: "Study alarms",
      description: "Scheduled study task alarms",
      importance: 5,
      visibility: 1,
      vibration: true,
      sound: "default",
    });
  }

  function notificationIdForTask(id: string) {
    let hash = 0;
    for (let index = 0; index < id.length; index += 1) hash = ((hash * 31) + id.charCodeAt(index)) >>> 0;
    return hash % 2147483647;
  }

  async function scheduleNativeAlarm(task: StudyTask) {
    if (!Capacitor.isNativePlatform()) return;
    const permission = await LocalNotifications.requestPermissions();
    if (permission.display !== "granted") {
      toast.error("Allow notifications to ring study alarms.");
      return;
    }
    await createNativeAlarmChannel();
    await LocalNotifications.schedule({
      notifications: [{
        id: task.notificationId || notificationIdForTask(task.id),
        title: "AI Study Buddy",
        body: `It is time to: ${task.name}`,
        schedule: { at: new Date(scheduleValue(task)), allowWhileIdle: true },
        channelId: "study-alarms",
        sound: "default",
      }],
    });
  }

  async function cancelNativeAlarm(task: StudyTask) {
    if (!Capacitor.isNativePlatform()) return;
    await LocalNotifications.cancel({ notifications: [{ id: task.notificationId || notificationIdForTask(task.id) }] });
  }

  async function addTask() {
    const name = title.trim();
    if (!name) {
      toast.error("Enter a study task.");
      return;
    }
    if (!date || !time) {
      toast.error("Choose a date and time.");
      return;
    }
    const task: StudyTask = {
      id: crypto.randomUUID(),
      name,
      date,
      time,
      done: false,
      notificationId: notificationIdForTask(name + date + time + Date.now()),
    };
    setTasks((current) => [...current, task]);
    await scheduleNativeAlarm(task);
    setTitle("");
    toast.success("Study alarm scheduled");
  }

  function saveExamDate() {
    if (!examDate) {
      toast.error("Choose an exam date.");
      return;
    }
    localStorage.setItem(EXAM_KEY, examDate);
    toast.success("Exam date saved");
  }

  async function testAlarm() {
    if (Capacitor.isNativePlatform()) {
      const permission = await LocalNotifications.requestPermissions();
      if (permission.display !== "granted") {
        toast.error("Allow notifications before testing the alarm.");
        return;
      }
      await createNativeAlarmChannel();
      await LocalNotifications.schedule({
        notifications: [{
          id: 900000001,
          title: "AI Study Buddy",
          body: "Test study alarm",
          schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true },
          channelId: "study-alarms",
          sound: "default",
        }],
      });
      toast.success("Test alarm scheduled in 2 seconds");
      return;
    }
    ringAlarm("Test study alarm");
  }

  return (
    <div className="p-5 md:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Time to focus</p>
          <h1 className="mt-1 text-2xl font-bold text-[#102a43] md:text-3xl">Study Planner</h1>
          <p className="mt-1 text-sm text-slate-500">Schedule tasks with sound, vibration, and browser notifications.</p>
        </div>
        <button onClick={testAlarm} className="flex h-10 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 text-sm font-bold text-blue-700">
          <Volume2 size={16} />Test alarm
        </button>
      </header>

      <div className="mt-7 grid gap-5 lg:grid-cols-[1.55fr_.75fr]">
        <section className="surface rounded-3xl p-5 md:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-[#102a43]">Scheduled study tasks</h2>
            {notificationPermission !== "granted" && (
              <button onClick={enableNotifications} className="flex h-9 items-center gap-2 rounded-lg bg-blue-50 px-3 text-xs font-bold text-blue-700">
                <BellRing size={15} />Enable alerts
              </button>
            )}
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-[1fr_150px_120px_auto]">
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Study task name" className="h-11 rounded-xl border border-slate-200 px-3 text-sm" />
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="h-11 rounded-xl border border-slate-200 px-3 text-sm" />
            <input type="time" value={time} onChange={(event) => setTime(event.target.value)} className="h-11 rounded-xl border border-slate-200 px-3 text-sm" />
            <button onClick={addTask} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#102a43] to-blue-700 px-4 text-sm font-semibold text-white">
              <Plus size={16} />Add
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {tasks.length ? [...tasks]
              .sort((a, b) => scheduleValue(a) - scheduleValue(b))
              .map((task) => (
                <div key={task.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3">
                  <button
                    onClick={() => {
                      const nextDone = !task.done;
                      setTasks((current) => current.map((item) => item.id === task.id ? { ...item, done: nextDone } : item));
                      if (nextDone) void cancelNativeAlarm(task);
                      else void scheduleNativeAlarm({ ...task, done: false });
                    }}
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg border ${task.done ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300"}`}
                    aria-label={task.done ? "Mark task incomplete" : "Mark task complete"}
                  >
                    {task.done && <Check size={14} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-semibold ${task.done ? "text-slate-400 line-through" : "text-[#102a43]"}`}>{task.name}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><Clock3 size={12} />{new Date(`${task.date}T${task.time}:00`).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>
                  </div>
                  <button onClick={() => { void cancelNativeAlarm(task); setTasks((current) => current.filter((item) => item.id !== task.id)); }} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500" aria-label={`Delete ${task.name}`}>
                    <Trash2 size={16} />
                  </button>
                </div>
              )) : (
              <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center">
                <BellRing className="mx-auto text-slate-300" size={28} />
                <p className="mt-3 font-semibold text-[#102a43]">No study alarms yet</p>
                <p className="mt-1 text-sm text-slate-500">Add a task with a date and time.</p>
              </div>
            )}
          </div>
        </section>

        <section className="surface rounded-3xl p-5">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-50 text-violet-600"><CalendarDays size={21} /></span>
          <h2 className="mt-4 font-bold text-[#102a43]">Upcoming exam</h2>
          {examDate ? (
            <div className="mt-3 rounded-2xl bg-violet-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-violet-600">Exam date</p>
              <p className="mt-1 font-bold text-[#102a43]">{new Date(`${examDate}T12:00:00`).toLocaleDateString([], { dateStyle: "long" })}</p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Not scheduled</p>
          )}
          <input type="date" value={examDate} onChange={(event) => setExamDate(event.target.value)} className="mt-4 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" />
          <button onClick={saveExamDate} className="mt-3 h-11 w-full rounded-xl border border-slate-200 text-sm font-bold text-[#102a43] hover:border-blue-300 hover:text-blue-700">Save exam date</button>
        </section>
      </div>
    </div>
  );
}
