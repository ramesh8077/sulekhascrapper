"use client";

import { KpiCard } from "@/components/dashboard/KpiCard";
import { RecentJobsTable } from "@/components/dashboard/RecentJobsTable";
import { useDashboard } from "@/hooks/useDashboard";
import { 
  Users, 
  Target, 
  Activity, 
  Zap,
  TrendingUp,
  ArrowRight
} from "lucide-react";
import Link from "next/link";
import { Spinner } from "@/components/ui/Spinner";

/**
 * [UI-DASHBOARD] Main overview page.
 * Displays 4 KPI cards and a table of recent jobs.
 */
export default function DashboardPage() {
  const { stats, jobs, loading } = useDashboard();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner className="w-10 h-10 text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Overview</h1>
          <p className="text-slate-500 mt-1">Real-time status of your Sulekha extraction pipeline</p>
        </div>
        
        <Link 
          href="/dashboard/jobs/new"
          className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all flex items-center gap-2"
        >
          <Zap className="w-4 h-4 fill-white" />
          New Extraction
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard 
          title="Total Leads" 
          value={stats?.total_leads?.toLocaleString()} 
          icon={Users} 
          color="indigo" 
          trend="+12%"
        />
        <KpiCard 
          title="Extracted Today" 
          value={stats?.leads_today?.toLocaleString()} 
          icon={Target} 
          color="emerald" 
          trend="+5%"
        />
        <KpiCard 
          title="Success Rate" 
          value={`${stats?.success_rate?.toFixed(1)}%`} 
          icon={Zap} 
          color="amber" 
          trend="Stable"
        />
        <KpiCard 
          title="Queue Status" 
          value={stats?.queue_size?.toLocaleString()} 
          icon={Activity} 
          color="rose" 
          trend="Active"
        />
      </div>

      {/* Recent Jobs Section */}
      <div className="mt-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-900">Recent Extraction Jobs</h2>
          <Link 
            href="/dashboard/jobs"
            className="text-indigo-600 font-medium text-sm flex items-center gap-1 hover:underline group"
          >
            View all jobs
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
        
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <RecentJobsTable jobs={jobs} />
        </div>
      </div>
    </div>
  );
}
