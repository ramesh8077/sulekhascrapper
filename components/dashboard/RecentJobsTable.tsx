"use client";

import { Badge } from "@/components/ui/Badge";
import { ScrapeJob } from "@/types";
import { Eye, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface RecentJobsTableProps {
  jobs: ScrapeJob[];
  serialStart?: number;
  onDelete?: (jobId: number) => void | Promise<void>;
}

/**
 * [UI] Table component for displaying recent scraping jobs.
 */
export function RecentJobsTable({ jobs, serialStart = 0, onDelete }: RecentJobsTableProps) {
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleDelete = async (e: React.MouseEvent, jobId: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onDelete || deletingId !== null) return;
    setDeletingId(jobId);
    try {
      await onDelete(jobId);
    } finally {
      setDeletingId(null);
    }
  };

  if (jobs.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500">
        No jobs found. Start your first extraction!
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50/50 border-b border-slate-200">
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest w-16">Sr No.</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Job Details</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Leads</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Status</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-center w-20">View</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-center">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {jobs.map((job, index) => (
            <tr
              key={job.id}
              className="group bg-transparent transition-all duration-500 ease-out hover:bg-gradient-to-r hover:from-indigo-100/85 hover:via-fuchsia-100/80 hover:to-pink-100/85 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.85),inset_0_-1px_0_rgba(99,102,241,0.18)]"
            >
              <td className="px-6 py-4 text-slate-500 font-medium tabular-nums">
                {serialStart + index + 1}
              </td>
              <td className="px-6 py-4">
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-900">
                    {job.campaign_name || job.keyword || 'Bulk Extraction'}
                  </span>
                  <span className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                    Created {new Date(job.created_at).toLocaleString()}
                  </span>
                </div>
              </td>
              <td className="px-6 py-4">
                <span className="text-sm font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                  {job.leads_collected}
                </span>
              </td>
              <td className="px-6 py-4">
                <Badge variant={job.status}>{job.status}</Badge>
              </td>
              <td className="px-6 py-4 text-center align-middle">
                <Link
                  href={`/dashboard/jobs/${job.id}`}
                  className="group/view relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-white to-fuchsia-50/70 text-slate-500 shadow-sm transition-all duration-300 hover:border-indigo-200/90 hover:from-indigo-100/80 hover:via-indigo-50/90 hover:to-fuchsia-100/70 hover:text-indigo-600 hover:shadow-md hover:shadow-indigo-500/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2"
                  title="View job details"
                  aria-label={`View details for job ${job.id}`}
                >
                  <span className="pointer-events-none absolute inset-0 rounded-xl bg-indigo-400/0 transition-colors duration-300 group-hover/view:bg-indigo-400/5" />
                  <Eye className="relative h-4 w-4 transition-all duration-300 group-hover/view:scale-110 group-active/view:scale-95 group-hover/view:text-indigo-600 group-hover/view:drop-shadow-[0_0_8px_rgba(99,102,241,0.45)]" />
                </Link>
              </td>
              <td className="px-6 py-4 text-center align-middle">
                <div className="flex justify-center items-center">
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, job.id)}
                    disabled={!!onDelete && deletingId === job.id}
                    className="group/del relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-100/80 bg-gradient-to-br from-rose-50/85 via-white to-amber-50/60 text-slate-500 shadow-sm transition-all duration-300 hover:border-rose-200/90 hover:from-rose-100/75 hover:via-rose-50/85 hover:to-orange-100/60 hover:text-rose-600 hover:shadow-md hover:shadow-rose-500/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 disabled:hover:border-rose-100/80 disabled:hover:from-rose-50/85 disabled:hover:via-white disabled:hover:to-amber-50/60 disabled:hover:text-slate-500 disabled:hover:shadow-sm"
                    title="Delete job"
                    aria-label={`Delete job ${job.id}`}
                  >
                    <span className="pointer-events-none absolute inset-0 rounded-xl bg-rose-400/0 transition-colors duration-300 group-hover/del:bg-rose-400/5 group-disabled/del:opacity-0" />
                    <Trash2
                      className={`relative h-4 w-4 transition-all duration-300 group-hover/del:scale-110 group-active/del:scale-95 group-hover/del:text-rose-600 ${deletingId === job.id ? "animate-pulse" : ""}`}
                    />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
