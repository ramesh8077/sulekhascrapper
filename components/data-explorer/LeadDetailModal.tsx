"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SulekhaLead } from "@/types";
import {
  X,
  Building2,
  Phone,
  MapPin,
  Tag,
  Star,
  MessageSquare,
  Link2,
  Hash,
  Briefcase,
  Calendar,
  ShieldCheck,
  Fingerprint,
  ExternalLink,
  Sparkles,
} from "lucide-react";

function formatDate(value: Date | string | undefined) {
  if (value === undefined) return "—";
  try {
    const d = typeof value === "string" ? new Date(value) : value;
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString();
  } catch {
    return String(value);
  }
}

interface LeadDetailModalProps {
  lead: SulekhaLead | null;
  onClose: () => void;
}

export function LeadDetailModal({ lead, onClose }: LeadDetailModalProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!lead) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [lead, onClose]);

  if (!lead || !mounted) return null;

  const rows: {
    icon: typeof Building2;
    label: string;
    value: ReactNode;
  }[] = [
    {
      icon: Building2,
      label: "Business",
      value: lead.business || "—",
    },
    {
      icon: Fingerprint,
      label: "Unique key",
      value: (
        <span className="font-mono text-xs break-all">{lead.unique_key}</span>
      ),
    },
    ...(lead.id != null
      ? [
          {
            icon: Hash,
            label: "Record ID",
            value: String(lead.id),
          },
        ]
      : []),
    {
      icon: Phone,
      label: "Mobile",
      value: lead.mobile || "—",
    },
    {
      icon: MapPin,
      label: "Address",
      value: lead.address || "—",
    },
    {
      icon: MapPin,
      label: "PIN code",
      value: lead.pin_code || "—",
    },
    {
      icon: Tag,
      label: "Category",
      value: lead.category || "—",
    },
    {
      icon: Star,
      label: "Rating",
      value: lead.rating != null && String(lead.rating).trim() !== "" ? lead.rating : "—",
    },
    {
      icon: MessageSquare,
      label: "Reviews",
      value:
        lead.reviews_count != null && Number.isFinite(Number(lead.reviews_count))
          ? Number(lead.reviews_count).toLocaleString()
          : "—",
    },
    {
      icon: ShieldCheck,
      label: "Verified",
      value: lead.is_verified === true ? "Yes" : lead.is_verified === false ? "No" : "—",
    },
    {
      icon: Briefcase,
      label: "Job ID",
      value: String(lead.job_id),
    },
    {
      icon: Calendar,
      label: "Scraped at",
      value: formatDate(lead.scraped_at),
    },
    {
      icon: Link2,
      label: "Source URL",
      value:
        lead.source_url ? (
          <a
            href={lead.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-700 font-medium underline-offset-2 hover:underline break-all"
          >
            {lead.source_url}
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        ) : (
          "—"
        ),
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex min-h-[100dvh] w-full max-w-none items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-detail-title"
    >
      <button
        type="button"
        className="absolute inset-0 min-h-full w-full bg-slate-900/45 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close dialog"
      />
      <div
        className="relative z-10 flex h-[min(78dvh,560px)] w-full max-w-[min(42rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl shadow-black/25 animate-in zoom-in-95 fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 bg-gradient-to-r from-indigo-500 via-fuchsia-500 to-pink-500" />

        <div className="relative px-6 pt-6 pb-4 border-b border-slate-100 bg-gradient-to-br from-indigo-50/90 via-white to-fuchsia-50/50">
          <div className="absolute top-4 right-4 flex items-center gap-2">
            {/* <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-600 border border-indigo-100 shadow-sm">
              <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
              Full record
            </span> */}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:text-slate-700 hover:bg-white/80 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-start gap-4 pr-20">
            <div className="relative shrink-0">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-indigo-400 to-fuchsia-500 opacity-40 blur-md animate-pulse" />
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-white shadow-lg ring-4 ring-white/80">
                <Building2 className="h-7 w-7 animate-float" aria-hidden />
              </div>
            </div>
            <div className="min-w-0 pt-4 ">
              <h2
                id="lead-detail-title"
                className="text-lg font-bold text-slate-900 leading-tight line-clamp-2"
              >
                {lead.business || "Lead details"}
              </h2>
              {/* <p className="mt-1 text-xs text-slate-500 font-mono truncate" title={lead.unique_key}>
                {lead.unique_key}
              </p> */}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <div className="grid gap-2 sm:grid-cols-2">
          {rows.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className={
                label === "Source URL" || label === "Address" || label === "Unique key"
                  ? "group flex gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-3 py-2.5 transition-colors hover:border-indigo-100 hover:bg-indigo-50/30 sm:col-span-2"
                  : "group flex gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-3 py-2.5 transition-colors hover:border-indigo-100 hover:bg-indigo-50/30"
              }
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-500 shadow-sm ring-1 ring-slate-100 group-hover:ring-indigo-200 group-hover:text-indigo-600 transition-all duration-300">
                <Icon className="h-4 w-4 group-hover:scale-110 transition-transform duration-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {label}
                </p>
                <div className="mt-0.5 text-sm text-slate-800 break-words">{value}</div>
              </div>
            </div>
          ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
