"use client";

import { Download, ChevronDown, FileSpreadsheet } from "lucide-react";
import { useEffect, useState } from "react";

interface ExportButtonProps {
  selectedKeys: string[];
  /** When true (all rows on page selected), export all leads from DB instead of selected keys */
  exportAllFromDb?: boolean;
  /** Rows excluded manually while "All" mode is active */
  excludedKeys?: string[];
  /** Current filters for "export all" (category, city/pin_code) */
  category?: string;
  city?: string;
  /** Specific job ID to filter by when exporting all from DB */
  jobId?: string | number;
}

/**
 * [UI] Export: when "All" is selected, exports all leads from DB; otherwise only selected rows.
 */
export function ExportButton({
  selectedKeys,
  exportAllFromDb = false,
  excludedKeys = [],
  category,
  city,
  jobId,
}: ExportButtonProps) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const disabled = !exportAllFromDb && selectedKeys.length === 0;

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const handleExport = async (format: "csv" | "xlsx") => {
    if (disabled || exporting) return;
    setExporting(true);
    setOpen(false);
    try {
      const body: Record<string, unknown> = { format };
      if (exportAllFromDb) {
        body.all = true;
        body.excludeKeys = excludedKeys;
        if (category?.trim()) body.category = category.trim();
        if (city?.trim()) body.pin_code = city.trim();
        if (jobId) body.job_id = jobId;
      } else {
        body.keys = selectedKeys;
      }
      const res = await fetch("/api/leads/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.error("Export failed:", err);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        format === "xlsx" ? "sulekha_leads.xlsx" : "sulekha_leads.csv";
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        title={
          disabled
            ? "Select one or more leads, or use All to export from DB"
            : exportAllFromDb
              ? "Export all leads from database (with current filters)"
              : `Export ${selectedKeys.length} selected lead(s)`
        }
        onClick={() => !disabled && setOpen(!open)}
        className={`px-5 py-2.5 border rounded-xl font-bold flex items-center gap-2 transition-all shadow-sm ${
          disabled
            ? "bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed"
            : "bg-white border-slate-200 text-slate-700 hover:border-indigo-500 hover:text-indigo-600"
        }`}
      >
        <Download className="w-4 h-4" />
        {exporting ? "Exporting…" : exportAllFromDb ? "Export" : "Export"}
        {/* {!disabled && (
          <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">
            {exportAllFromDb ? "All" : selectedKeys.length}
          </span>
        )} */}
        <ChevronDown
          className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && !disabled && (
        <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport("csv")}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            Export as CSV
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport("xlsx")}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-indigo-500" />
            Export as Excel (.xlsx)
          </button>
        </div>
      )}
    </div>
  );
}
