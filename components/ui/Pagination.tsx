"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  current: number;
  total: number;
  onChange: (page: number) => void;
}

/**
 * [UI] pagination component for data explorer.
 */
export function Pagination({ current, total, onChange }: PaginationProps) {
  const goToPage = (page: number) => {
    const clamped = Math.max(1, Math.min(total, page));
    if (clamped === current) return;
    onChange(clamped);
  };

  const pages = Array.from({ length: Math.min(5, total) }, (_, i) => {
    if (total <= 5) return i + 1;
    if (current <= 3) return i + 1;
    if (current >= total - 2) return total - 4 + i;
    return current - 2 + i;
  });

  return (
    <div className="flex items-center justify-between px-2">
      <div className="text-xs text-slate-500">
        Page <span className="font-bold text-slate-900">{current}</span> of <span className="font-bold text-slate-900">{total}</span>
      </div>
      
      <div className="flex items-center gap-1">
        <button
          disabled={current === 1}
          onClick={() => goToPage(1)}
          className="px-2.5 h-8 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-500 hover:bg-white disabled:opacity-50 transition-all"
        >
          First
        </button>

        <button
          disabled={current === 1}
          onClick={() => goToPage(current - 1)}
          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-white disabled:opacity-50 transition-all"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1 mx-2">
          {pages.map(p => (
            <button
              key={p}
              onClick={() => goToPage(p)}
              className={cn(
                "w-8 h-8 rounded-lg text-xs font-bold transition-all",
                current === p 
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20" 
                  : "text-slate-500 hover:bg-white hover:text-indigo-600"
              )}
            >
              {p}
            </button>
          ))}
        </div>

        <button
          disabled={current === total}
          onClick={() => goToPage(current + 1)}
          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-white disabled:opacity-50 transition-all"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <button
          disabled={current === total}
          onClick={() => goToPage(total)}
          className="px-2.5 h-8 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-500 hover:bg-white disabled:opacity-50 transition-all"
        >
          Last
        </button>
      </div>
    </div>
  );
}
