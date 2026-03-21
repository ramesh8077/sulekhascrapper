"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink, Layers, MapPin, Sparkles } from "lucide-react";
import { ServicesWordCloud } from "@/components/dashboard/ServicesWordCloud";
import { IndiaServiceMap } from "@/components/dashboard/IndiaServiceMap";
import { SULEKHA_SERVICES } from "@/lib/sulekhaServices";

export default function ServicesPage() {
  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-3 duration-500 pb-8">
      <div className="relative overflow-hidden rounded-3xl border border-indigo-200/60 bg-gradient-to-br from-white via-indigo-50/80 to-fuchsia-50/70 p-6 md:p-10 shadow-[0_20px_60px_-28px_rgba(79,70,229,0.45)]">
        <div className="pointer-events-none absolute -right-20 -top-16 h-56 w-56 rounded-full bg-cyan-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -left-10 bottom-0 h-48 w-48 rounded-full bg-fuchsia-400/25 blur-3xl" />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-3 max-w-2xl">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to dashboard
            </Link>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white shadow-lg shadow-indigo-500/30">
                <Layers className="w-6 h-6" />
              </span>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                  Sulekha{" "}
                  <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
                    services
                  </span>
                </h1>
                <p className="mt-1 text-slate-600 text-sm md:text-base">
                  Browse verticals you can target when creating scraping jobs — same keywords Sulekha uses
                  for listings.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white/80 px-3 py-1 text-xs font-medium text-indigo-800">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Visual catalog
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-xs font-medium text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-cyan-600" />
                India coverage hubs
              </span>
            </div>
          </div>

          <a
            href="https://www.sulekha.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 self-start rounded-2xl border border-indigo-200 bg-white/90 px-4 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:shadow-md hover:bg-white"
          >
            Open sulekha.com
            <ExternalLink className="w-4 h-4 opacity-70" />
          </a>
        </div>
      </div>

      {/* <section className="space-y-4">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Service word map</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Larger words are high-volume verticals on typical Sulekha campaigns.
            </p>
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            {SULEKHA_SERVICES.length} categories
          </p>
        </div>
        <ServicesWordCloud services={SULEKHA_SERVICES} />
      </section> */}

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">India map</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Pin markers highlight major metros — use these cities when configuring jobs for best coverage.
          </p>
        </div>
        <IndiaServiceMap />
      </section>

      <div className="rounded-2xl border border-indigo-100/70 bg-gradient-to-br from-slate-50/95 via-white to-indigo-50/50 p-5 md:p-6 shadow-sm shadow-indigo-500/5">
        <h3 className="text-sm font-semibold text-slate-800 mb-3">All slugs (for job keywords)</h3>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-sm text-slate-600">
          {SULEKHA_SERVICES.map((s) => (
            <li key={s.slug} className="flex items-baseline gap-2 min-w-0">
              <span className="text-indigo-500 shrink-0">·</span>
              <span className="truncate" title={s.slug}>
                <span className="font-medium text-slate-800">{s.label}</span>
                <span className="text-slate-400 ml-1.5 text-xs font-mono">{s.slug}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
