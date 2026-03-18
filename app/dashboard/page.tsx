"use client";

import { KpiCard } from "@/components/dashboard/KpiCard";
import { RecentJobsTable } from "@/components/dashboard/RecentJobsTable";
import { useDashboard } from "@/hooks/useDashboard";
import { api } from "@/lib/api";
import {
  Users,
  Target,
  Activity,
  Zap,
  ArrowRight
} from "lucide-react";
import Link from "next/link";
import { Spinner } from "@/components/ui/Spinner";

export default function DashboardPage() {
  const { stats, jobs, loading, refresh } = useDashboard();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[70vh]">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="w-10 h-10 text-indigo-600 animate-spin" />
          <p className="text-slate-500 text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-10">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
          <span className="text-indigo-500">Dashboard Overview</span> 
        </h1>
          <p className="text-slate-500 mt-1">
            Real-time status of your Sulekha extraction pipeline
          </p>
        </div>

        <Link
          href="/dashboard/jobs/new"
          className="group relative px-6 py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-indigo-500/40 transition-all flex items-center gap-2 overflow-hidden"
        >
          <span className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition" />
          <Zap className="w-4 h-4 fill-white relative z-10" />
          <span className="relative z-10">New Extraction</span>
        </Link>
      </div>

      {/* KPI SECTION */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Total Leads"
            value={stats?.total_leads?.toLocaleString()}
            icon={Users}
            color="indigo"
            trend="+12%"
          />
        </div>

        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Extracted Today"
            value={stats?.leads_today?.toLocaleString()}
            icon={Target}
            color="emerald"
            trend="+5%"
          />
        </div>

        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Success Rate"
            value={`${stats?.success_rate?.toFixed(1)}%`}
            icon={Zap}
            color="amber"
            trend="Stable"
          />
        </div>

        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Queue Status"
            value={stats?.queue_size?.toLocaleString()}
            icon={Activity}
            color="rose"
            trend="Active"
          />
        </div>
      </div>

      {/* RECENT JOBS */}
      <div className="space-y-5">

        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900">
            Recent Extraction Jobs
          </h2>

          <Link
            href="/dashboard/jobs"
            className="flex items-center gap-1 text-indigo-600 text-sm font-medium group"
          >
            View all jobs
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="bg-white/80 backdrop-blur-lg border border-slate-200 rounded-2xl shadow-md hover:shadow-lg transition-all overflow-hidden">

          {/* subtle top gradient line */}
          <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

          <RecentJobsTable
            jobs={jobs}
            onDelete={async (jobId) => {
              await api.delete(`/jobs/${jobId}`);
              await refresh();
            }}
          />
        </div>
      </div>
    </div>
  );
}