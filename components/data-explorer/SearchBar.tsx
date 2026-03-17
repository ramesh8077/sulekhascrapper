"use client";

import { Search } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (val: string) => void;
  onSearch: () => void;
}

/**
 * [UI] Search bar with enter key support.
 */
export function SearchBar({ value, onChange, onSearch }: SearchBarProps) {
  return (
    <div className="relative group">
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
      <input 
        type="text" 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onSearch()}
        placeholder="Search by business name, address, or mobile..."
        className="w-full pl-12 pr-4 py-3 bg-slate-50 border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-indigo-500/30 focus:ring-4 focus:ring-indigo-500/5 transition-all outline-none"
      />
      <button 
        onClick={onSearch}
        className="absolute right-2 top-1/2 -translate-y-1/2 bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-all opacity-0 group-focus-within:opacity-100"
      >
        Search
      </button>
    </div>
  );
}
