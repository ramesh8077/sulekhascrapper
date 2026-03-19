"use client";

import { useEffect, useState, use } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { 
  Activity, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ArrowLeft,
  XCircle
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { JobProgress } from "@/types";

/**
 * [UI] Job Details & Real-time Progress page.
 */
export default function JobDetailsPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = use(paramsPromise);
  const router = useRouter();
  const [progress, setProgress] = useState<JobProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [killing, setKilling] = useState(false);

  const fetchProgress = async () => {
    try {
      const resp = await api.get(`/jobs/${params.id}/progress`);
      setProgress(resp.data);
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
  if (error || !progress) return <div className="text-center py-20 text-rose-500 font-bold">Failed to load job progress.</div>;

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
              <Activity className={`w-8 h-8 ${progress.status === 'running' ? 'text-indigo-600 animate-pulse' : 'text-slate-400'}`} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Job #{params.id}</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={progress.status}>{progress.status}</Badge>
                <span className="text-xs text-slate-400 font-medium">Monitoring real-time extraction</span>
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Estimated Completion</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5 flex items-center gap-1 justify-end">
                <Clock className="w-4 h-4 text-indigo-500" />
                {progress.eta_minutes} mins left
              </p>
            </div>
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
          </div>
        </div>

        {/* Progress Visualization */}
        <div className="p-8 space-y-10">
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-sm font-bold text-slate-500">Extraction Progress</p>
                <h3 className="text-4xl font-black text-slate-900 mt-1">
                  {progress.percent_complete.toFixed(1)}<span className="text-indigo-600">%</span>
                </h3>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Success Rate</p>
                <p className="text-lg font-bold text-emerald-600">
                  {((progress.leads_collected / (progress.processed_urls || 1)) * 100).toFixed(1)}%
                </p>
              </div>
            </div>

            <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden shadow-inner border border-slate-200/50">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all duration-1000 ease-out relative"
                style={{ width: `${progress.percent_complete}%` }}
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse opacity-20" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-4">
              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl text-center">
                <p className="text-[10px] font-bold text-indigo-400 uppercase">Processed</p>
                <p className="text-2xl font-black text-indigo-700">{progress.processed_urls}</p>
              </div>
              <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-center">
                <p className="text-[10px] font-bold text-emerald-400 uppercase">Leads Saved</p>
                <p className="text-2xl font-black text-emerald-700">{progress.leads_collected}</p>
              </div>
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-center">
                <p className="text-[10px] font-bold text-rose-400 uppercase">Failed/Skip</p>
                <p className="text-2xl font-black text-rose-700">{progress.total_urls - progress.processed_urls}</p>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* <div className="space-y-4">
              <h4 className="font-bold text-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                Live Feed
              </h4>
              <div className="bg-slate-900 rounded-2xl p-4 font-mono text-[11px] text-indigo-400 h-40 overflow-y-auto space-y-1 custom-scrollbar">
                <p className="opacity-50">[SYSTEM] Worker instance Alpha-9 initiated...</p>
                <p className="opacity-50">[NETWORK] Tor circuit rotated (Circuit #402)</p>
                <p className="text-emerald-400">[PARSER] Strategy 1 success. Extracted "Reliable Packers".</p>
                <p className="text-slate-500">[FETCH] Fetching URL: sulekha.com/bangalore/packers-and-movers...</p>
                <p className="text-emerald-400">[SAVE] MySQL batch insert successful (500 rows).</p>
                <p className="text-indigo-300">➜ Processing next batch of 1000 URLs...</p>
              </div>
            </div> */}

            {/* <div className="space-y-4">
              <h4 className="font-bold text-slate-800 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-500" />
                Infrastructure Health
              </h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <span className="text-xs font-semibold text-slate-600">MySQL Connection</span>
                  <Badge variant="completed">Active</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <span className="text-xs font-semibold text-slate-600">Redis Queue Size</span>
                  <span className="text-sm font-bold text-indigo-600">{progress.total_urls - progress.processed_urls}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <span className="text-xs font-semibold text-slate-600">Tor Status</span>
                  <Badge variant="completed">Rotating</Badge>
                </div>
              </div>
            </div> */}
          </div>
        </div>
      </div>
    </div>
  );
  
}
