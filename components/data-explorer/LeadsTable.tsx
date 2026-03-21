"use client";

import { useRef, useEffect, useState } from "react";
import { SulekhaLead } from "@/types";
import { Copy, MapPin, Tag, Check, Eye } from "lucide-react";
import { LeadDetailModal } from "@/components/data-explorer/LeadDetailModal";

interface LeadsTableProps {
  leads: SulekhaLead[];
  serialStart?: number;
  selectedKeys: string[];
  /** True only when all rows were selected via the "All" header; cleared when any row is toggled individually */
  selectedViaAll?: boolean;
  /** Keys manually unselected while "All" mode is active */
  excludedKeys?: string[];
  onToggleKey: (uniqueKey: string) => void;
  onToggleAllVisible: () => void;
}

/**
 * [UI] High-performance table for lead data.
 */
export function LeadsTable({
  leads,
  serialStart = 0,
  selectedKeys,
  selectedViaAll = false,
  excludedKeys = [],
  onToggleKey,
  onToggleAllVisible,
}: LeadsTableProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [viewingLead, setViewingLead] = useState<SulekhaLead | null>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);

  const pageKeys = leads.map((l) => l.unique_key);
  const isRowSelected = (uniqueKey: string) =>
    selectedViaAll
      ? !excludedKeys.includes(uniqueKey)
      : selectedKeys.includes(uniqueKey);

  const allVisibleSelected =
    pageKeys.length > 0 && pageKeys.every((k) => isRowSelected(k));
  const allCheckboxChecked = selectedViaAll && allVisibleSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      // Keep the header checkbox binary only: checked or blank (no minus state)
      selectAllRef.current.indeterminate = false;
    }
  }, [selectedViaAll, allVisibleSelected]);

  if (leads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-400">
        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
          <Tag className="w-8 h-8 opacity-20" />
        </div>
        <p className="font-medium">No leads found matching your criteria</p>
      </div>
    );
  }

  const copyToClipboard = async (text: string, key: string) => {
    const str = String(text ?? "").trim();
    if (!str) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(str);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = str;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch (_) {
      // Ignore clipboard errors
    }
  };

  const formatRating = (value: unknown) => {
    if (value === null || value === undefined) return "N/A";
    const raw = String(value).trim();
    if (!raw) return "N/A";
    const num = Number(raw);
    if (Number.isFinite(num)) return `${num.toFixed(1)} / 5`;
    return `${raw} / 5`;
  };

  const formatReviewsCount = (value: unknown) => {
    if (value === null || value === undefined) return "N/A";
    const num = Number(value);
    if (!Number.isFinite(num)) return "N/A";
    return Math.max(0, Math.trunc(num)).toLocaleString();
  };

  return (
    <div className="overflow-x-auto">
      <LeadDetailModal lead={viewingLead} onClose={() => setViewingLead(null)} />
      <table className="w-full text-left border-collapse">
        <thead className="bg-slate-50/80 border-b border-slate-200 sticky top-0 z-20 backdrop-blur-md">
          <tr>
            <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest w-14 text-center">
              <label className="inline-flex flex-col items-center gap-1 cursor-pointer select-none">
                <span className="text-[10px] leading-tight text-slate-400 font-semibold normal-case tracking-normal">
                  All
                </span>
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allCheckboxChecked}
                  onChange={onToggleAllVisible}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  title="Select or clear all rows (current page); other pages auto-select when you visit them"
                />
              </label>
            </th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest w-16">Sr No.</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Business</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Contact Info</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Location</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Category</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Rating</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Reviews</th>
            <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest w-20 text-center">
              View
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {leads.map((lead, index) => (
            <tr
              key={lead.unique_key}
              className="group bg-transparent transition-all duration-500 ease-out hover:bg-gradient-to-r hover:from-indigo-100/85 hover:via-fuchsia-100/80 hover:to-pink-100/85 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.85),inset_0_-1px_0_rgba(99,102,241,0.18)]"
            >
              <td className="px-4 py-4 text-center align-middle">
                <input
                  type="checkbox"
                  checked={isRowSelected(lead.unique_key)}
                  onChange={() => onToggleKey(lead.unique_key)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  aria-label={`Select ${lead.business}`}
                />
              </td>
              <td className="px-6 py-4 text-slate-500 font-medium tabular-nums">
                {serialStart + index + 1}
              </td>
              <td className="px-6 py-4 max-w-xs">
                <div className="flex flex-col">
                  <span
                    className="font-bold text-slate-900 line-clamp-1"
                    title={lead.business || ""}
                  >
                    {lead.business}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-tighter">ID: {lead.unique_key.slice(0, 8)}...</span>
                </div>
              </td>
              <td className="px-6 py-4">
                {lead.mobile ? (
                  <div className="flex items-center gap-2 group/contact">
                    <span className="text-sm font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                      {lead.mobile}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        copyToClipboard(lead.mobile!, lead.unique_key);
                      }}
                      className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600 transition-all inline-flex items-center justify-center"
                      title="Copy number"
                    >
                      {copiedKey === lead.unique_key ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 italic">No mobile</span>
                )}
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-2 max-w-xs overflow-hidden">
                  <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                  <span
                    className="text-xs text-slate-600 line-clamp-1"
                    title={lead.address || "N/A"}
                  >
                    {lead.address || 'N/A'}
                  </span>
                  {/* {lead.pin_code && (
                    <Badge variant="pending" className="bg-slate-100 border-none px-1.5 py-0">
                      {lead.pin_code}
                    </Badge>
                  )} */}
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-2">
                  <Tag className="w-3 h-3 text-indigo-400" />
                  <span
                    className="text-xs font-medium text-slate-600 line-clamp-1"
                    title={lead.category || "N/A"}
                  >
                    {lead.category?.split(',')[0] || "N/A"}
                  </span>
                </div>
              </td>
              <td className="px-6 py-4">
                <span className="text-xs font-semibold text-slate-700">
                  {formatRating(lead.rating)}
                </span>
              </td>
              <td className="px-6 py-4">
                <span className="text-xs text-slate-600">
                  {formatReviewsCount(lead.reviews_count)}
                </span>
              </td>
              <td className="px-4 py-4 text-center align-middle">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setViewingLead(lead);
                  }}
                  className="group/view relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-white to-fuchsia-50/70 text-slate-500 shadow-sm transition-all duration-300 hover:border-indigo-200/90 hover:from-indigo-100/80 hover:via-indigo-50/90 hover:to-fuchsia-100/70 hover:text-indigo-600 hover:shadow-md hover:shadow-indigo-500/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2"
                  title="View full record"
                  aria-label={`View full record for ${lead.business || "lead"}`}
                >
                  <span className="pointer-events-none absolute inset-0 rounded-xl bg-indigo-400/0 group-hover/view:bg-indigo-400/5 transition-colors duration-300" />
                  <Eye className="relative h-4 w-4 transition-all duration-300 group-hover/view:scale-110 group-active/view:scale-95 group-hover/view:text-indigo-600 group-hover/view:drop-shadow-[0_0_8px_rgba(99,102,241,0.45)]" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
