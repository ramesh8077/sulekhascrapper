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
              <td className="px-6 py-4">
                <div className="flex justify-center items-center gap-1">
                  <Link
                    href={`/dashboard/jobs/${job.id}`}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                    title="View job details"
                    aria-label={`View details for job ${job.id}`}
                  >
                    <Eye className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, job.id)}
                    disabled={!!onDelete && deletingId === job.id}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Delete job"
                  >
                    <Trash2 className={`w-4 h-4 ${deletingId === job.id ? 'animate-pulse' : ''}`} />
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
