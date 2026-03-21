"use client";

import { RecentJobsTable } from "@/components/dashboard/RecentJobsTable";
import { Briefcase, LoaderCircle, RefreshCcw, X, Zap } from "lucide-react";
import Link from "next/link";
import { Spinner } from "@/components/ui/Spinner";
import { Pagination } from "@/components/ui/Pagination";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

type JobStatusFilter = "all" | "running" | "failed" | "completed";

export default function JobsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<JobStatusFilter>("all");
  const [mounted, setMounted] = useState(false);
  const [openCampaignModal, setOpenCampaignModal] = useState(false);
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    campaign_name: "",
    keyword: "",
    location_filter: "",
    leads_limit: 100,
  });

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const statusQuery = statusFilter !== "all" ? `&status=${statusFilter}` : "";
      const resp = await api.get(`/jobs?page=${page}&size=10${statusQuery}`);
      setJobs(resp.data.jobs);
      setTotal(resp.data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [page, statusFilter]);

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

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">

        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-indigo-100">
              <Briefcase className="w-7 h-7 text-indigo-600" />
            </span>
            <span className="text-indigo-500">Scraping Jobs</span> 
          </h1>

          <p className="text-slate-500 mt-2">
            Manage and monitor your extraction workflows
          </p>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex items-center gap-3 flex-wrap justify-end">
          <div
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white/95 shadow-sm p-1"
            role="tablist"
            aria-label="Filter jobs by status"
          >
            {[
              { id: "all", label: "All" },
              { id: "running", label: "Running" },
              { id: "failed", label: "Failed" },
              { id: "completed", label: "Completed" },
            ].map((option) => {
              const active = statusFilter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatusFilter(option.id as JobStatusFilter);
                    setPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                    active
                      ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Refresh */}
          <button
            onClick={() => fetchJobs()}
            className="group relative p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 shadow-sm hover:shadow-md transition-all"
          >
            <RefreshCcw
              className={`w-5 h-5 text-slate-600 transition-transform ${
                loading ? "animate-spin" : "group-hover:rotate-90"
              }`}
            />
          </button>

          {/* New Job */}
          <button
            type="button"
            onClick={() => setOpenCampaignModal(true)}
            className="group relative px-6 py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-indigo-500/40 transition-all flex items-center gap-2 overflow-hidden"
          >
            <span className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition" />
            <Zap className="w-4 h-4 fill-white relative z-10" />
            <span className="relative z-10">New Campaign</span>
          </button>
        </div>
      </div>

      {/* TABLE CONTAINER */}
      <div className="relative rounded-2xl border border-slate-200 bg-white/80 backdrop-blur-lg shadow-md overflow-hidden hover:shadow-lg transition-all">

        {/* Gradient top border */}
        <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

        {/* Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-20 flex flex-col items-center justify-center gap-3">
            <Spinner className="w-10 h-10 text-indigo-600 animate-spin" />
            <p className="text-sm text-slate-500">Loading jobs...</p>
          </div>
        )}

        {/* TABLE */}
        {!loading && jobs.length > 0 && (
          <RecentJobsTable
            jobs={jobs}
            serialStart={(page - 1) * 10}
            onDelete={async (jobId) => {
              await api.delete(`/jobs/${jobId}`);
              await fetchJobs();
            }}
          />
        )}

        {/* EMPTY STATE */}
        {!loading && jobs.length === 0 && (
          <div className="py-24 text-center text-slate-500">
            <div className="flex justify-center mb-4">
              <div className="p-4 bg-indigo-100 rounded-full">
                <Briefcase className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
            <p className="text-lg font-semibold text-slate-700">
              No jobs found
            </p>
            <p className="text-sm mt-1">
              Start a new extraction job to see results here
            </p>

            <button
              type="button"
              onClick={() => setOpenCampaignModal(true)}
              className="inline-flex mt-5 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition"
            >
              Create New Job
            </button>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && total > 10 && jobs.length > 0 && (
          <div className="p-4 border-t border-slate-100 bg-slate-50/60 backdrop-blur flex justify-end">
            <Pagination
              current={page}
              total={Math.ceil(total / 10)}
              onChange={setPage}
            />
          </div>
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
                  <h3 className="text-xl font-semibold text-slate-900">
                    Start New Campaign
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Set campaign name, category, city and leads limit to begin extraction.
                  </p>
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
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Campaign Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter Campaign Name (Optional)"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
                    value={campaignForm.campaign_name}
                    onChange={(e) =>
                      setCampaignForm({
                        ...campaignForm,
                        campaign_name: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Category
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Enter Category"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
                      value={campaignForm.keyword}
                      onChange={(e) =>
                        setCampaignForm({
                          ...campaignForm,
                          keyword: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Enter City"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
                      value={campaignForm.location_filter}
                      onChange={(e) =>
                        setCampaignForm({
                          ...campaignForm,
                          location_filter: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-medium text-slate-700">
                      Leads Limit (with phone number)
                    </label>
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