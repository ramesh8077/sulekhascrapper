"use client";

import { X } from "lucide-react";

interface FilterPanelProps {
  category: string;
  setCategory: (val: string) => void;
}

const CATEGORIES = [
  "Packers and Movers",
  "Pest Control Services",
  "Home Cleaning Services",
  "AC Repair & Services",
  "Electricians",
  "Plumbers",
  "Painters",
  "Interior Designers",
  "Catering Services",
  "Wedding Photographers"
];

/**
 * [UI] Filter options panel for categories.
 */
export function FilterPanel({ category, setCategory }: FilterPanelProps) {
  return (
    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 mb-6 relative">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Quick Categories</h4>
        {category && (
          <button 
            onClick={() => setCategory('')}
            className="text-xs text-rose-500 font-bold flex items-center gap-1 hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>
      
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat === category ? '' : cat)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
              category === cat 
                ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20 scale-105" 
                : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-600"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  );
}
