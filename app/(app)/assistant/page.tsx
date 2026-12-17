"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, Send, Sparkles } from "lucide-react";

type Message = { role: "assistant" | "user"; text: string };

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Hi! I'm Buddy AI. What would you like to learn today?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function send(text = input) {
    const prompt = text.trim();
    if (!prompt || loading) return;
    setInput("");
    setMessages((current) => [...current, { role: "user", text: prompt }]);
    setLoading(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, task: "chat" }),
      });
      const data = await response.json();
      setMessages((current) => [
        ...current,
        { role: "assistant", text: data.error || data.text || "I couldn't generate a response." },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        { role: "assistant", text: "The AI service is unavailable right now. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-68px)] flex-col overflow-hidden md:h-screen">
      <header className="border-b border-slate-200/80 bg-white/90 px-5 py-4 backdrop-blur-xl md:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="relative grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-200">
              <Bot size={22} />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
            </span>
            <div>
              <h1 className="text-base font-bold text-[#102a43]">Buddy AI</h1>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Personal study assistant
              </p>
            </div>
          </div>
          <div className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500 md:block">
            AI conversation
          </div>
        </div>
      </header>

      <div className="assistant-scroll flex-1 overflow-y-auto px-5 py-6 md:px-8">
        <div className="mx-auto max-w-4xl space-y-5">
          {messages.map((message, index) => (
            <div key={index} className={`flex items-end gap-2.5 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              {message.role === "assistant" && (
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md">
                  <Bot size={15} />
                </span>
              )}
              <div className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[15px] leading-7 md:max-w-[72%] ${message.role === "user" ? "message-user" : "message-assistant"}`}>
                {message.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-end gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                <Bot size={15} />
              </span>
              <div className="message-assistant flex gap-1.5 rounded-2xl px-4 py-4">
                <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="border-t border-slate-200/80 bg-white/95 p-3 backdrop-blur-xl md:p-4">
        <div className="mx-auto max-w-4xl">
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {["Explain a concept", "Create practice questions", "Help with an assignment"].map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => send(suggestion)}
                className="suggestion-button flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600"
              >
                <Sparkles size={13} className="text-violet-500" />
                {suggestion}
              </button>
            ))}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
            className="assistant-composer flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/60"
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
              placeholder="Ask Buddy AI anything..."
              className="h-11 min-w-0 flex-1 border-0 bg-transparent px-3 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="send-button grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={19} /> : <Send size={19} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
