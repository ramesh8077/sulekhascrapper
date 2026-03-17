"use client";

import { useAnalytics } from "@/hooks/useAnalytics";
import { CategoryBarChart } from "@/components/analytics/CategoryBarChart";
import { LeadsLineChart } from "@/components/analytics/LeadsLineChart";
import { PinCodeBarChart } from "@/components/analytics/PinCodeBarChart";
import { Spinner } from "@/components/ui/Spinner";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { MapPin, Tag, TrendingUp, BarChart } from "lucide-react";

/**
 * [UI-ANALYTICS] Analytics page with 3 charts and summary cards.
 */
export default function AnalyticsPage() {
  const { data, summary, loading } = useAnalytics();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner className="w-10 h-10 text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Analytics Dashboard</h1>
        <p className="text-slate-500 mt-1">Deep insights into categorized leads and trends</p>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KpiCard 
          title="Top Category" 
          value={summary?.top_category || 'N/A'} 
          icon={Tag} 
          color="indigo" 
        />
        <KpiCard 
          title="Top Pin Code" 
          value={summary?.top_pin_code || 'N/A'} 
          icon={MapPin} 
          color="emerald" 
        />
        <KpiCard 
          title="Avg Leads/Job" 
          value={summary?.avg_leads_per_job?.toFixed(1) || '0'} 
          icon={TrendingUp} 
          color="amber" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Leads over time line chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-500" />
              Extraction Trends
            </h3>
          </div>
          <div className="h-80">
            <LeadsLineChart data={data?.leads_over_time || []} />
          </div>
        </div>

        {/* Categories bar chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <BarChart className="w-5 h-5 text-emerald-500" />
              Top Business Categories
            </h3>
          </div>
          <div className="h-80">
            <CategoryBarChart data={data?.by_category || []} />
          </div>
        </div>

        {/* Pin codes distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-rose-500" />
              Pin Code Distribution (Top 20)
            </h3>
          </div>
          <div className="h-80">
            <PinCodeBarChart data={data?.by_pin_code || []} />
          </div>
        </div>
      </div>
    </div>
  );
}
