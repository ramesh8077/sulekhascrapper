"use client";

import { useDashboard } from "@/hooks/useDashboard";
import { RecentJobsTable } from "@/components/dashboard/RecentJobsTable";
import { Briefcase, Plus, RefreshCcw } from "lucide-react";
import Link from "next/link";
import { Spinner } from "@/components/ui/Spinner";
import { Pagination } from "@/components/ui/Pagination";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";

/**
 * [UI] Scraping Jobs list page.
 */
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
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <Briefcase className="w-8 h-8 text-indigo-600" />
            Scraping Jobs
          </h1>
          <p className="text-slate-500 mt-1">Manage and monitor your extraction workflows</p>
        </div>
        
        <div className="flex gap-3">
          <button 
            onClick={() => fetchJobs()}
            className="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-all"
          >
            <RefreshCcw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link 
            href="/dashboard/jobs/new"
            className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            New Job
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Spinner className="w-10 h-10 text-indigo-600" />
          </div>
        ) : (
          <>
            <RecentJobsTable jobs={jobs} />
            {total > 10 && (
              <div className="p-4 bg-slate-50/50 border-t border-slate-100">
                <Pagination 
                  current={page} 
                  total={Math.ceil(total / 10)} 
                  onChange={setPage} 
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
