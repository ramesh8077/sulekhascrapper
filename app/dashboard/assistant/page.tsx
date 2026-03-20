"use client";

import { Bot } from "lucide-react";
import { AiAssistantCard } from "@/components/dashboard/AiAssistantCard";

export default function AssistantPage() {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
          <span className="p-2 rounded-xl bg-indigo-100">
            <Bot className="w-7 h-7 text-indigo-600" />
          </span>
          <span className="text-indigo-500">Bot Assistant</span>
        </h1>
        <p className="text-slate-500 mt-2">
          Ask questions about your stored leads and get quick insights.
        </p>
      </div>

      <AiAssistantCard />
    </div>
  );
}
