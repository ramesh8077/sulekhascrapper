"use client";

import { useAnalytics } from "@/hooks/useAnalytics";
import { CategoryBarChart } from "@/components/analytics/CategoryBarChart";
import { LeadsLineChart } from "@/components/analytics/LeadsLineChart";
import { PinCodeBarChart } from "@/components/analytics/PinCodeBarChart";
import { Spinner } from "@/components/ui/Spinner";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { MapPin, Tag, TrendingUp, BarChart } from "lucide-react";

export default function AnalyticsPage() {
  const { data, summary, loading } = useAnalytics();

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-[70vh] gap-3">
        <Spinner className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="text-sm text-slate-500">Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* HEADER */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
          <span className="text-indigo-500">Analytics Dashboard</span> 
        </h1>
        <p className="text-slate-500 mt-2">
          Deep insights into categorized leads and trends
        </p>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Top Category"
            value={summary?.top_category || "N/A"}
            icon={Tag}
            color="indigo"
          />
        </div>

        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Top Pin Code"
            value={summary?.top_pin_code || "N/A"}
            icon={MapPin}
            color="emerald"
          />
        </div>

        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Avg Leads/Job"
            value={summary?.avg_leads_per_job?.toFixed(1) || "0"}
            icon={TrendingUp}
            color="amber"
          />
        </div>
      </div>

      {/* CHARTS GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">

        {/* LINE CHART */}
        <div className="relative bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">

          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

          <div className="px-6 pt-6 pb-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-500/10">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
              </span>
              Extraction Trends
            </h3>
          </div>

          <div className="h-80 px-6 pb-6">
            <LeadsLineChart data={data?.leads_over_time || []} />
          </div>

          {/* Empty state */}
          {(!data?.leads_over_time || data.leads_over_time.length === 0) && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
              No trend data available
            </div>
          )}
        </div>

        {/* CATEGORY BAR */}
        <div className="relative bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">

          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />

          <div className="px-6 pt-6 pb-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-500/10">
                <BarChart className="w-5 h-5 text-emerald-600" />
              </span>
              Top Business Categories
            </h3>
            <p className="text-slate-500 text-sm mt-1">Top 5 by lead count</p>
          </div>

          <div className="h-72 px-6 pb-6">
            <CategoryBarChart data={(data?.by_category || []).slice(0, 5)} />
          </div>

          {(!data?.by_category || data.by_category.length === 0) && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm bg-slate-50/50">
              No category data available
            </div>
          )}
        </div>

        {/* PINCODE FULL WIDTH */}
        <div className="relative bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden xl:col-span-2">

          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 to-pink-500" />

          <div className="px-6 pt-6 pb-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-rose-500/10">
                <MapPin className="w-5 h-5 text-rose-600" />
              </span>
              Pin Code Distribution (Top 20)
            </h3>
          </div>

          <div className="h-80 px-6 pb-6">
            <PinCodeBarChart data={data?.by_pin_code || []} />
          </div>

          {(!data?.by_pin_code || data.by_pin_code.length === 0) && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
              No pin code data available
            </div>
          )}
        </div>
      </div>
    </div>
  );
}