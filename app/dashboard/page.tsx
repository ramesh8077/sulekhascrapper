"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { RecentJobsTable } from "@/components/dashboard/RecentJobsTable";
import { useDashboard } from "@/hooks/useDashboard";
import { useAnalytics } from "@/hooks/useAnalytics";
import { CategoryBarChart } from "@/components/analytics/CategoryBarChart";
import { PinCodeBarChart } from "@/components/analytics/PinCodeBarChart";
import { TopCitiesPieChart } from "@/components/analytics/TopCitiesPieChart";
import { api } from "@/lib/api";
import {
  Users,
  Target,
  Zap,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  X,
  XCircle,
  Tag,
  PieChart,
  BarChart,
  Building2,
  TrendingUp,
  Star,
} from "lucide-react";
import Link from "next/link";
import { Spinner } from "@/components/ui/Spinner";

export default function DashboardPage() {
  const router = useRouter();
  const { stats, jobs, loading: dashboardLoading, refresh } = useDashboard();
  const { data: analyticsData, summary: analyticsSummary, loading: analyticsLoading } = useAnalytics();
  const [mounted, setMounted] = useState(false);
  const [openCampaignModal, setOpenCampaignModal] = useState(false);
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    campaign_name: "",
    keyword: "",
    location_filter: "",
    leads_limit: 100,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenCampaignModal(false);
    };
    if (openCampaignModal) window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [openCampaignModal]);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingCampaign(true);
    try {
      const resp = await api.post("/jobs/create", campaignForm);
      setOpenCampaignModal(false);
      router.push(`/dashboard/jobs/${resp.data.job_id}`);
    } catch (error) {
      console.error(error);
      alert("Failed to create job. Please try again.");
    } finally {
      setCreatingCampaign(false);
    }
  };

  if (dashboardLoading) {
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

        <button
          type="button"
          onClick={() => setOpenCampaignModal(true)}
          className="group relative px-6 py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-indigo-500/40 transition-all flex items-center gap-2 overflow-hidden"
        >
          <span className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition" />
          <Zap className="w-4 h-4 fill-white relative z-10" />
          <span className="relative z-10">New Campaign </span>
        </button>
      </div>

      {/* KPI SECTION */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-6">
        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Total Leads"
            value={(stats?.total_leads ?? 0).toLocaleString()}
            icon={Users}
            color="indigo"
            trend="+12%"
          />
        </div>

        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Today Leads"
            value={(stats?.leads_today ?? 0).toLocaleString()}
            icon={Target}
            color="emerald"
            trend="+5%"
          />
        </div>

        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Completed Jobs"
            value={(stats?.completed_jobs ?? 0).toLocaleString()}
            icon={CheckCircle2}
            color="indigo"
          />
        </div>

        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Running Jobs"
            value={(stats?.active_jobs ?? 0).toLocaleString()}
            icon={LoaderCircle}
            color="amber"
          />
        </div>

        <div className="hover:scale-[1.02] transition-transform duration-300">
          <KpiCard
            title="Failed Jobs"
            value={(stats?.failed_jobs ?? 0).toLocaleString()}
            icon={XCircle}
            color="rose"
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

      <hr className="border-slate-200" />

      {/* ANALYTICS SECTION */}
      <div className="space-y-10">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Analytics <span className="text-indigo-500">Insights</span>
          </h2>
          <p className="text-slate-500 mt-1">Deep insights into categorized leads and trends</p>
        </div>

        {analyticsLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Spinner className="w-8 h-8 text-indigo-500 animate-spin" />
            <p className="text-sm text-slate-500">Loading analytics...</p>
          </div>
        ) : (
          <>
            {/* KPI CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="hover:scale-[1.02] transition-transform duration-300">
                <KpiCard
                  title="Top Category"
                  value={analyticsSummary?.top_category || "N/A"}
                  icon={Tag}
                  color="indigo"
                />
              </div>

              <div className="hover:scale-[1.02] transition-transform duration-300">
                <KpiCard
                  title="Top City"
                  value={(analyticsData?.by_city?.[0]?.name || "").replace(/\s*-\s*$/, "") || "N/A"}
                  icon={Building2}
                  color="emerald"
                />
              </div>

              <div className="hover:scale-[1.02] transition-transform duration-300">
                <KpiCard
                  title="Avg Leads/Job"
                  value={analyticsSummary?.avg_leads_per_job?.toFixed(1) || "0"}
                  icon={TrendingUp}
                  color="amber"
                />
              </div>
            </div>

            {/* CHARTS GRID */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* TOP CITIES PIE */}
              <div className="relative bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
                <div className="px-6 pt-6 pb-4">
                  <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                    <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-500/10">
                      <PieChart className="w-5 h-5 text-indigo-600" />
                    </span>
                    Top Cities by Leads
                  </h3>
                  <p className="text-slate-500 text-sm mt-1">Dynamic share of leads by city</p>
                </div>
                <div className="h-80 pl-6 pr-14 pb-6">
                  <TopCitiesPieChart data={analyticsData?.by_city || []} />
                </div>
                {(!analyticsData?.by_city || analyticsData.by_city.length === 0) && (
                  <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
                    No city data available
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
                  <CategoryBarChart data={(analyticsData?.by_category || []).slice(0, 5)} />
                </div>
                {(!analyticsData?.by_category || analyticsData.by_category.length === 0) && (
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
                      <Star className="w-5 h-5 text-rose-600" />
                    </span>
                    Top Reviewed Categories (Top 10)
                  </h3>
                  <p className="text-slate-500 text-sm mt-1">Categories ranked by total reviews count</p>
                </div>
                <div className="h-80 px-6 pb-6">
                  <PinCodeBarChart data={analyticsData?.by_category_reviews || []} />
                </div>
                {(!analyticsData?.by_category_reviews || analyticsData.by_category_reviews.length === 0) && (
                  <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
                    No review data available
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {mounted &&
        openCampaignModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close new campaign modal"
            className="absolute inset-0 bg-slate-900/55 backdrop-blur-sm"
            onClick={() => setOpenCampaignModal(false)}
          />

          <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
            <div className="px-6 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between">
              <div>
                <h3 className="text-xl font-semibold text-slate-900">Start New Campaign</h3>
                <p className="text-sm text-slate-500 mt-1">Set campaign name, category, city and leads limit to begin extraction.</p>
              </div>
              <button
                type="button"
                onClick={() => setOpenCampaignModal(false)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Campaign Name</label>
                <input
                  type="text"
                  placeholder="Enter Campaign Name (Optional)"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
                  value={campaignForm.campaign_name}
                  onChange={(e) => setCampaignForm({ ...campaignForm, campaign_name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter Category"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
                    value={campaignForm.keyword}
                    onChange={(e) => setCampaignForm({ ...campaignForm, keyword: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">City</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter City"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
                    value={campaignForm.location_filter}
                    onChange={(e) => setCampaignForm({ ...campaignForm, location_filter: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700">Leads Limit (with phone number)</label>
                  <span className="text-sm font-semibold text-emerald-600 tabular-nums bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-100">
                    {campaignForm.leads_limit.toLocaleString()} leads
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="5000"
                  step="10"
                  className="w-full h-2.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-emerald-500 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-emerald-500 [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-emerald-500 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white"
                  value={campaignForm.leads_limit}
                  onChange={(e) =>
                    setCampaignForm({
                      ...campaignForm,
                      leads_limit: parseInt(e.target.value, 10),
                    })
                  }
                />
                <div className="flex justify-between mt-1 text-xs text-slate-400">
                  <span>Quick (10)</span>
                  <span>Deep (5,000)</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOpenCampaignModal(false)}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingCampaign}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2"
                >
                  {creatingCampaign ? (
                    <Spinner className="w-4 h-4" />
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      Start Campaign
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}