"use client";

import { Download, ChevronDown, FileJson, FileSpreadsheet } from "lucide-react";
import { useState } from "react";

/**
 * [UI] Data export button with format selection dropdown.
 */
export function ExportButton({ category }: { category?: string }) {
  const [open, setOpen] = useState(false);

  const handleExport = (format: 'csv' | 'xlsx') => {
    const url = `/api/leads/export?format=${format}${category ? `&category=${category}` : ''}`;
    window.open(url, '_blank');
    setOpen(false);
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setOpen(!open)}
        className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold flex items-center gap-2 hover:border-indigo-500 hover:text-indigo-600 transition-all shadow-sm"
      >
        <Download className="w-4 h-4" />
        Export Data
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <button 
            onClick={() => handleExport('csv')}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            Export as CSV
          </button>
          <button 
            onClick={() => handleExport('xlsx')}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-indigo-500" />
            Export as Excel (.xlsx)
          </button>
        </div>
      )}
    </div>
  );
}
