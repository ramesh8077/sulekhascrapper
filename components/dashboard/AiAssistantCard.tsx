"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Bot, Loader2, SendHorizonal, Sparkles, User2 } from "lucide-react";
import { api } from "@/lib/api";

type ChatRole = "user" | "assistant";

type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
};

const DEFAULT_OPTIONS = [
  "Show total leads",
  "Any lead from Lucknow",
  "Top categories",
  "Jobs status summary",
  "Recent jobs",
];

export function AiAssistantCard() {
  const [input, setInput] = useState("");
  const [isInputFromSuggestion, setIsInputFromSuggestion] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchingSuggestions, setSearchingSuggestions] = useState(false);
  const [liveSuggestions, setLiveSuggestions] = useState<string[]>([]);
  const [quickOptions, setQuickOptions] = useState<string[]>(DEFAULT_OPTIONS);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "How may I help you? I can answer from your stored lead tables.",
    },
  ]);

  const canSend = useMemo(
    () => input.trim().length > 0 && isInputFromSuggestion && !loading,
    [input, isInputFromSuggestion, loading]
  );
  const filteredTypeahead = useMemo(() => {
    if (!input.trim()) return [];
    return liveSuggestions.slice(0, 5);
  }, [input, liveSuggestions]);

  useEffect(() => {
    const typed = input.trim();
    if (!typed) {
      setLiveSuggestions([]);
      setSearchingSuggestions(false);
      return;
    }

    let isActive = true;
    const timer = setTimeout(async () => {
      setSearchingSuggestions(true);
      try {
        const resp = await api.get("/assistant/suggest", { params: { q: typed } });
        const next = Array.isArray(resp?.data?.suggestions) ? resp.data.suggestions : [];
        if (isActive) setLiveSuggestions(next.slice(0, 5));
      } catch (_) {
        if (isActive) setLiveSuggestions([]);
      } finally {
        if (isActive) setSearchingSuggestions(false);
      }
    }, 220);

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [input]);

  const pushMessage = (role: ChatRole, text: string) => {
    setMessages((prev) => [
      ...prev,
      { id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, role, text },
    ]);
  };

  const askAssistant = async (question: string) => {
    const clean = question.trim();
    if (!clean || loading) return;

    pushMessage("user", clean);
    setInput("");
    setIsInputFromSuggestion(false);
    setLoading(true);
    try {
      const resp = await api.post("/assistant", { message: clean });
      const answer = String(resp?.data?.answer ?? "I do not have an answer yet.");
      const nextOptions = Array.isArray(resp?.data?.suggestions) ? resp.data.suggestions : DEFAULT_OPTIONS;
      setQuickOptions(nextOptions.slice(0, 5));
      pushMessage("assistant", answer);
    } catch (_) {
      pushMessage("assistant", "I could not process your request right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isInputFromSuggestion) {
      pushMessage("assistant", "Please select one suggestion from the list before sending.");
      return;
    }
    await askAssistant(input);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-lg shadow-md hover:shadow-lg transition-all overflow-visible">
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />

      <div className="px-6 pt-5 pb-4 border-b border-slate-100">
        <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-indigo-100 animate-pulse">
            <Bot className="w-4 h-4 text-indigo-600" />
          </span>
          AI Table Assistant
        </h2>
        <p className="text-sm text-slate-500 mt-1">Ask about leads, cities, categories, phone coverage, and filtered lead lists.</p>
      </div>

      <div className="p-5 space-y-4">
        <div className="flex flex-wrap gap-2 animate-in fade-in duration-500">
          {quickOptions.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => askAssistant(option)}
              disabled={loading}
              className="text-xs px-3 py-1.5 rounded-full border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors disabled:opacity-60"
            >
              {option}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 h-72 overflow-y-auto space-y-3">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300 ${
                message.role === "assistant"
                  ? "bg-white border border-slate-200 text-slate-700"
                  : "bg-indigo-600 text-white ml-auto"
              }`}
            >
              <div className="mb-1 flex items-center gap-1.5 text-[11px] opacity-80">
                {message.role === "assistant" ? (
                  <>
                    <Sparkles className="w-3 h-3" />
                    Assistant
                  </>
                ) : (
                  <>
                    <User2 className="w-3 h-3" />
                    You
                  </>
                )}
              </div>
              <p className="whitespace-pre-line leading-relaxed">{message.text}</p>
            </div>
          ))}

          {loading && (
            <div className="max-w-[70%] rounded-2xl px-3.5 py-2.5 text-sm bg-white border border-slate-200 text-slate-600 flex items-center gap-2 animate-in fade-in duration-200">
              <Loader2 className="w-4 h-4 animate-spin" />
              Thinking...
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="flex-1 relative">
            <input
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setIsInputFromSuggestion(false);
              }}
              placeholder="Type and select a suggestion..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition"
            />

            {(searchingSuggestions || filteredTypeahead.length > 0) && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 rounded-xl border border-slate-200 bg-white shadow-lg p-1.5 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                {searchingSuggestions && (
                  <div className="px-2.5 py-2 text-xs text-slate-400">Checking answerable suggestions...</div>
                )}
                {filteredTypeahead.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setInput(suggestion);
                      setIsInputFromSuggestion(true);
                      setLiveSuggestions([]);
                    }}
                    className="w-full text-left px-2.5 py-2 text-sm text-slate-700 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
                {!searchingSuggestions && filteredTypeahead.length === 0 && (
                  <div className="px-2.5 py-2 text-xs text-slate-400">No answerable suggestion found.</div>
                )}
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={!canSend}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
          >
            <SendHorizonal className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>
    </section>
  );
}
