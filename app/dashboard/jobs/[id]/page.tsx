"use client";

import { useEffect, useState, use } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { 
  Activity, 
  Clock, 
  ArrowLeft,
  XCircle,
  Database,
  Search
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { JobProgress, ScrapeJob, SulekhaLead } from "@/types";
import { LeadsTable } from "@/components/data-explorer/LeadsTable";
import { Pagination } from "@/components/ui/Pagination";
import { ExportButton } from "@/components/data-explorer/ExportButton";

const LEADS_PAGE_SIZE = 10;

/**
 * [UI] Job Details & Real-time Progress page.
 */
export default function JobDetailsPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = use(paramsPromise);
  const router = useRouter();
  
  // Job & Progress State
  const [progress, setProgress] = useState<JobProgress | null>(null);
  const [job, setJob] = useState<ScrapeJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [killing, setKilling] = useState(false);

  // Leads State
  const [leads, setLeads] = useState<SulekhaLead[]>([]);
  const [leadsTotal, setLeadsTotal] = useState(0);
  const [leadsPage, setLeadsPage] = useState(1);
  const [leadsLoading, setLeadsLoading] = useState(false);

  // Selection Logic
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [selectedViaAll, setSelectedViaAll] = useState(false);
  const [excludedKeys, setExcludedKeys] = useState<string[]>([]);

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

  const fetchLeads = async () => {
    setLeadsLoading(true);
    try {
      const resp = await api.get(`/jobs/${params.id}/leads?page=${leadsPage}&size=${LEADS_PAGE_SIZE}`);
      setLeads(resp.data.leads);
      setLeadsTotal(resp.data.total);
    } catch (e) {
      console.error("Failed to fetch leads:", e);
    } finally {
      setLeadsLoading(false);
    }
  };

  // Selection Handlers
  const toggleKey = (uniqueKey: string) => {
    if (selectedViaAll) {
      setExcludedKeys((prev) =>
        prev.includes(uniqueKey)
          ? prev.filter((k) => k !== uniqueKey)
          : [...prev, uniqueKey]
      );
      return;
    }
    setSelectedKeys((prev) =>
      prev.includes(uniqueKey)
        ? prev.filter((k) => k !== uniqueKey)
        : [...prev, uniqueKey]
    );
  };

  const toggleAllVisible = () => {
    if (selectedViaAll) {
      setSelectedViaAll(false);
      setSelectedKeys([]);
      setExcludedKeys([]);
      return;
    }
    setSelectedViaAll(true);
    setExcludedKeys([]);
    const pageKeys = leads.map((l) => l.unique_key);
    setSelectedKeys((prev) => [...new Set([...prev, ...pageKeys])]);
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
    const interval = setInterval(fetchProgress, 5000); // Poll progress every 5s
    return () => clearInterval(interval);
  }, [params.id]);

  useEffect(() => {
    fetchLeads();
  }, [params.id, leadsPage]);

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
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Link 
        href="/dashboard/jobs"
        className="text-slate-500 hover:text-indigo-600 flex items-center gap-1 mb-2 transition-colors group w-fit"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to Jobs
      </Link>

      {/* JOB SUMMARY CARD */}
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

          <div className="pt-8 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Campaign</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 line-clamp-1" title={job.campaign_name || ""}>
                {job.campaign_name || "Untitled"}
              </p>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Category</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 line-clamp-1" title={job.keyword || ""}>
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
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Limit</p>
              <p className="text-sm font-semibold text-slate-900 mt-1">
                {job.leads_limit.toLocaleString()} leads
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* LEADS COLLECTED SECTION */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-500" />
              Leads Generated
              {leadsTotal > 0 && (
                <span className="ml-2 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-600 text-xs font-bold">
                  {leadsTotal} total
                </span>
              )}
            </h2>
            
            <div className="flex items-center gap-2">
               {leadsLoading && <Spinner className="w-4 h-4 text-indigo-500" />}
               {!isTerminal && <span className="text-[10px] font-bold text-slate-400 uppercase animate-pulse">Live Updating...</span>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ExportButton
              selectedKeys={selectedKeys}
              exportAllFromDb={selectedViaAll}
              excludedKeys={excludedKeys}
              jobId={params.id}
            />
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-slate-200 shadow-lg overflow-hidden relative min-h-[400px]">
          {/* Top gradient bar */}
          <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

          {leadsLoading && leads.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/50 backdrop-blur-sm z-10">
              <Spinner className="w-8 h-8 text-indigo-600" />
              <p className="text-sm text-slate-500 font-medium">Fetching job leads...</p>
            </div>
          ) : leads.length > 0 ? (
            <>
              <LeadsTable
                leads={leads}
                serialStart={(leadsPage - 1) * LEADS_PAGE_SIZE}
                selectedKeys={selectedKeys}
                selectedViaAll={selectedViaAll}
                excludedKeys={excludedKeys}
                onToggleKey={toggleKey}
                onToggleAllVisible={toggleAllVisible}
              />
              
              {leadsTotal > LEADS_PAGE_SIZE && (
                <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
                  <Pagination
                    current={leadsPage}
                    total={Math.ceil(leadsTotal / LEADS_PAGE_SIZE)}
                    onChange={setLeadsPage}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-32 text-slate-400">
               <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4 border border-dashed border-slate-200">
                 <Search className="w-10 h-10 opacity-20" />
               </div>
               <p className="text-lg font-bold text-slate-600">No leads collected yet</p>
               <p className="text-sm mt-1">This job hasn't discovered any profile matches yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
