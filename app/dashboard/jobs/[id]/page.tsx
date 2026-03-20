"use client";

import { useEffect, useState, use } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { 
  Activity, 
  Clock, 
  ArrowLeft,
  XCircle
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { JobProgress, ScrapeJob } from "@/types";

/**
 * [UI] Job Details & Real-time Progress page.
 */
export default function JobDetailsPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = use(paramsPromise);
  const router = useRouter();
  const [progress, setProgress] = useState<JobProgress | null>(null);
  const [job, setJob] = useState<ScrapeJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [killing, setKilling] = useState(false);

  const fetchProgress = async () => {
    try {
      const [progressResp, jobResp] = await Promise.all([
        api.get(`/jobs/${params.id}/progress`),
        api.get(`/jobs/${params.id}`),
      ]);
      setProgress(progressResp.data);
      setJob(jobResp.data);
      setError(false);
    } catch (e) {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleKillProcess = async () => {
    setKilling(true);
    try {
      await api.delete(`/jobs/${params.id}`);
      router.push("/dashboard/jobs");
    } catch (e) {
      console.error(e);
      setKilling(false);
    }
  };

  useEffect(() => {
    fetchProgress();
    const interval = setInterval(fetchProgress, 5000); // Poll every 5s
    return () => clearInterval(interval);
  }, [params.id]);

  if (loading) return <div className="flex justify-center py-20"><Spinner className="w-10 h-10 text-indigo-600" /></div>;
  if (error || !progress || !job) return <div className="text-center py-20 text-rose-500 font-bold">Failed to load job progress.</div>;

  const effectiveStatus = job.status || progress.status;
  const isCompleted = effectiveStatus === "completed";
  const isTerminal = ["completed", "failed", "cancelled"].includes(effectiveStatus);
  const totalUrls = Math.max(progress.total_urls || 0, job.total_urls_estimate || 0);
  const processedUrls = isCompleted ? totalUrls : progress.processed_urls;
  const safeProcessed = Math.max(processedUrls || 0, 0);
  const safeTotal = Math.max(totalUrls || 0, 0);
  const percentComplete = isCompleted
    ? 100
    : Math.min(Math.max(progress.percent_complete || 0, 0), 100);
  const remainingUrls = Math.max(safeTotal - safeProcessed, 0);
  const etaMinutes = isCompleted ? 0 : Math.max(progress.eta_minutes || 0, 0);
  const successRate = safeProcessed > 0 ? (progress.leads_collected / safeProcessed) * 100 : 0;
  const statusDescription =
    effectiveStatus === "completed"
      ? "Extraction finished successfully."
      : effectiveStatus === "running"
        ? "Monitoring real-time extraction."
        : effectiveStatus === "pending"
          ? "Job is queued and waiting to start."
          : effectiveStatus === "cancelled"
            ? "This job was cancelled."
            : "This job is not active.";

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Link 
        href="/dashboard/jobs"
        className="text-slate-500 hover:text-indigo-600 flex items-center gap-1 mb-6 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to Jobs
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        {/* Header section with status */}
        <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white border border-slate-200 rounded-2xl flex items-center justify-center shadow-sm">
              <Activity className={`w-8 h-8 ${effectiveStatus === 'running' ? 'text-indigo-600 animate-pulse' : effectiveStatus === 'completed' ? 'text-emerald-600' : 'text-slate-400'}`} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Job #{params.id}</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={effectiveStatus}>{effectiveStatus}</Badge>
                <span className="text-xs text-slate-400 font-medium">{statusDescription}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Estimated Completion</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5 flex items-center gap-1 justify-end">
                <Clock className="w-4 h-4 text-indigo-500" />
                {etaMinutes === 0 ? "Completed" : `${etaMinutes} mins left`}
              </p>
            </div>
            {!isTerminal && (
              <button
                type="button"
                onClick={handleKillProcess}
                disabled={killing}
                className="px-4 py-2 text-rose-600 font-bold text-xs bg-rose-50 border border-rose-100 rounded-xl hover:bg-rose-100 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Delete this job and all its leads permanently"
              >
                <XCircle className={`w-4 h-4 ${killing ? 'animate-pulse' : ''}`} />
                {killing ? 'Deleting…' : 'Kill Process'}
              </button>
            )}
          </div>
        </div>

        {/* Progress Visualization */}
        <div className="p-8 space-y-10">
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-sm font-bold text-slate-500">Extraction Progress</p>
                <h3 className="text-4xl font-black text-slate-900 mt-1">
                  {percentComplete.toFixed(1)}<span className="text-indigo-600">%</span>
                </h3>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Success Rate</p>
                <p className="text-lg font-bold text-emerald-600">
                  {successRate.toFixed(1)}%
                </p>
              </div>
            </div>

            <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden shadow-inner border border-slate-200/50">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all duration-1000 ease-out relative"
                style={{ width: `${percentComplete}%` }}
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse opacity-20" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-4">
              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl text-center">
                <p className="text-[10px] font-bold text-indigo-400 uppercase">Processed</p>
                <p className="text-2xl font-black text-indigo-700">{safeProcessed}</p>
              </div>
              <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-center">
                <p className="text-[10px] font-bold text-emerald-400 uppercase">Leads Saved</p>
                <p className="text-2xl font-black text-emerald-700">{progress.leads_collected}</p>
              </div>
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-center">
                <p className="text-[10px] font-bold text-rose-400 uppercase">Remaining</p>
                <p className="text-2xl font-black text-rose-700">{remainingUrls}</p>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Campaign</p>
              <p className="text-sm font-semibold text-slate-900 mt-1">
                {job.campaign_name || "Untitled Campaign"}
              </p>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Category</p>
              <p className="text-sm font-semibold text-slate-900 mt-1">
                {job.keyword || "N/A"}
              </p>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">City</p>
              <p className="text-sm font-semibold text-slate-900 mt-1">
                {job.location_filter || "N/A"}
              </p>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Target profiles</p>
              <p className="text-sm font-semibold text-slate-900 mt-1">
                {safeTotal.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
  
}
