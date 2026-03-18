"use client";

import { RecentJobsTable } from "@/components/dashboard/RecentJobsTable";
import { Briefcase, Plus, RefreshCcw } from "lucide-react";
import Link from "next/link";
import { Spinner } from "@/components/ui/Spinner";
import { Pagination } from "@/components/ui/Pagination";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const resp = await api.get(`/jobs?page=${page}&size=10`);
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
  }, [page]);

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
        <div className="flex items-center gap-3">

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
          <Link
            href="/dashboard/jobs/new"
            className="group relative px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-indigo-500/40 transition-all flex items-center gap-2 overflow-hidden"
          >
            <span className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition" />
            <Plus className="w-5 h-5 relative z-10" />
            <span className="relative z-10">New Job</span>
          </Link>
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

            <Link
              href="/dashboard/jobs/new"
              className="inline-flex mt-5 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition"
            >
              Create New Job
            </Link>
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
    </div>
  );
}