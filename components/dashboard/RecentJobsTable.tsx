import { Badge } from "@/components/ui/Badge";
import { ScrapeJob } from "@/types";
import { format } from "date-fns";
import { ExternalLink, Play, Trash2 } from "lucide-react";
import Link from "next/link";

interface RecentJobsTableProps {
  jobs: ScrapeJob[];
}

/**
 * [UI] Table component for displaying recent scraping jobs.
 */
export function RecentJobsTable({ jobs }: RecentJobsTableProps) {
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
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Job Details</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Progress</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Leads</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Status</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {jobs.map((job) => (
            <tr key={job.id} className="hover:bg-slate-50/50 transition-colors group">
              <td className="px-6 py-4">
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-900">{job.keyword || 'Bulk Extraction'}</span>
                  <span className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                    Created {new Date(job.created_at).toLocaleString()}
                  </span>
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="w-full max-w-[120px] bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-indigo-500 h-full transition-all duration-1000"
                    style={{ width: `${Math.min(100, (job.processed_urls / job.total_urls_estimate) * 100 || 0)}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-500 mt-1 block">
                  {job.processed_urls} / {job.total_urls_estimate} URLs
                </span>
              </td>
              <td className="px-6 py-4">
                <span className="text-sm font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                  {job.leads_collected}
                </span>
              </td>
              <td className="px-6 py-4">
                <Badge variant={job.status}>{job.status}</Badge>
              </td>
              <td className="px-6 py-4 text-right">
                <div className="flex items-center justify-end gap-2">
                  <Link 
                    href={`/dashboard/jobs/${job.id}`}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                  <button className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all">
                    <Trash2 className="w-4 h-4" />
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
