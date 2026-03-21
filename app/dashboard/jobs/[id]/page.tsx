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
  Search,
  BarChart3,
  Users,
  Hourglass,
  MapPin,
  Tag,
  Target,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { JobProgress, ScrapeJob, SulekhaLead } from "@/types";
import { LeadsTable } from "@/components/data-explorer/LeadsTable";
import { Pagination } from "@/components/ui/Pagination";
import { ExportButton } from "@/components/data-explorer/ExportButton";
import { cn } from "@/lib/utils";

const LEADS_PAGE_SIZE = 10;

type JobMetaRow = {
  label: string;
  value: string;
  icon: LucideIcon;
  gradient: string;
  iconRing: string;
};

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

  const jobMetaRows: JobMetaRow[] = [
    {
      label: "Campaign",
      value: job.campaign_name || "Untitled",
      icon: Target,
      gradient: "from-indigo-500 via-violet-500 to-fuchsia-500",
      iconRing: "bg-indigo-500/10 text-indigo-600 ring-1 ring-indigo-500/20",
    },
    {
      label: "Category",
      value: job.keyword || "N/A",
      icon: Tag,
      gradient: "from-violet-500 via-purple-500 to-indigo-500",
      iconRing: "bg-violet-500/10 text-violet-700 ring-1 ring-violet-500/20",
    },
    {
      label: "City",
      value: job.location_filter || "N/A",
      icon: MapPin,
      gradient: "from-emerald-500 via-teal-500 to-cyan-500",
      iconRing: "bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20",
    },
    {
      label: "Limit",
      value: `${job.leads_limit.toLocaleString()} leads`,
      icon: Database,
      gradient: "from-amber-500 via-orange-500 to-rose-500",
      iconRing: "bg-amber-500/10 text-amber-800 ring-1 ring-amber-500/25",
    },
  ];

  const extractionStats = [
    {
      label: "Processed Profile",
      value: safeProcessed,
      icon: BarChart3,
      chip: "bg-indigo-500/12 text-indigo-600 ring-indigo-500/15",
    },
    {
      label: "Leads saved",
      value: progress.leads_collected,
      icon: Users,
      chip: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/15",
    },
    {
      label: "Remaining Profile",
      value: remainingUrls,
      icon: Hourglass,
      chip: "bg-rose-500/12 text-rose-700 ring-rose-500/15",
    },
  ] as const;

  return (
    <div className="relative -mt-7 md:-mt-9 lg:-mt-10 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Soft page glow — shorter so it doesn’t add visual weight at the top */}
      <div className="pointer-events-none absolute -inset-x-4 -top-2 h-48 -z-10 overflow-hidden rounded-[2rem] opacity-90">
        <div className="absolute right-0 top-0 h-44 w-44 rounded-full bg-indigo-400/11 blur-3xl" />
        <div className="absolute left-0 bottom-0 h-36 w-36 rounded-full bg-violet-400/9 blur-3xl" />
      </div>

      <Link
        href="/dashboard/jobs"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors group w-fit"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white shadow-sm group-hover:border-indigo-200 group-hover:shadow-md transition-all">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        </span>
        Back to Jobs
      </Link>

      {/* PAGE HEADER — matches Scraping Jobs / Dashboard pattern */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 md:gap-5">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight flex flex-wrap items-center gap-3">
            <span className="inline-flex p-2 rounded-xl bg-indigo-100 shadow-sm ring-1 ring-indigo-500/10">
              <Activity
                className={`w-7 h-7 ${
                  effectiveStatus === "running"
                    ? "text-indigo-600 animate-pulse"
                    : effectiveStatus === "completed"
                      ? "text-emerald-600"
                      : "text-slate-500"
                }`}
              />
            </span>
            <span>
              <span className="text-indigo-500">Job</span>{" "}
              <span className="font-mono text-slate-800 tabular-nums">#{params.id}</span>
            </span>
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={effectiveStatus}>{effectiveStatus}</Badge>
            <span className="text-sm text-slate-500">{statusDescription}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:gap-4 shrink-0">
          <div className="rounded-xl border border-slate-200/80 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Estimated completion</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500 shrink-0" />
              {etaMinutes === 0 ? "Completed" : `${etaMinutes} mins left`}
            </p>
          </div>
          {!isTerminal && (
            <button
              type="button"
              onClick={handleKillProcess}
              disabled={killing}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 text-rose-700 font-semibold text-sm bg-white border border-rose-200 rounded-xl shadow-sm hover:bg-rose-50 hover:border-rose-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              title="Delete this job and all its leads permanently"
            >
              <XCircle className={`w-4 h-4 shrink-0 ${killing ? "animate-pulse" : ""}`} />
              {killing ? "Deleting…" : "Kill process"}
            </button>
          )}
        </div>
      </div>

      {/* PROGRESS — single compact panel (same metrics, less vertical bulk) */}
      <section className="space-y-4" aria-labelledby="job-extraction-heading">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/75 bg-white/95 shadow-sm ring-1 ring-slate-900/[0.04]">
          <div
            className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500"
            aria-hidden
          />
          <div className="p-4 sm:p-5 pt-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <h2 id="job-extraction-heading" className="text-base font-semibold text-slate-800">
                  Extraction progress
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Live pipeline throughput for this run</p>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Completion</p>
                <p
                  className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 tabular-nums mt-0.5"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <span className="bg-gradient-to-br from-slate-900 to-slate-600 bg-clip-text text-transparent">
                    {percentComplete.toFixed(1)}
                  </span>
                  <span className="text-indigo-600">%</span>
                </p>
              </div>
              <div className="text-left sm:text-right min-w-[9rem]">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Success rate</p>
                <p className="text-lg font-semibold text-emerald-600 tabular-nums">{successRate.toFixed(1)}%</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Leads per processed URL</p>
              </div>
            </div>

            <div className="relative pt-0.5">
              <div className="h-2 w-full rounded-full bg-slate-200/90 overflow-hidden ring-1 ring-slate-200/70 shadow-inner">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-[width] duration-1000 ease-out relative overflow-hidden"
                  style={{ width: `${percentComplete}%` }}
                >
                  <span className="absolute inset-0 bg-white/20" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-0.5">
              {extractionStats.map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.label}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200/70 bg-slate-50/90 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]"
                  >
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1",
                        row.chip
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={2} aria-hidden />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{row.label}</p>
                      <p className="text-base font-bold tabular-nums text-slate-900 leading-tight">{row.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Job parameters — individual accent cards */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-px flex-1 max-w-12 bg-gradient-to-r from-indigo-400/50 to-transparent" aria-hidden />
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Target scope</p>
            <span className="h-px flex-1 bg-gradient-to-l from-indigo-400/50 to-transparent" aria-hidden />
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {jobMetaRows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl border border-slate-200/75 bg-white/95 p-5 pt-6 shadow-sm",
                    "ring-1 ring-slate-900/[0.04] transition-all duration-300",
                    "hover:-translate-y-0.5 hover:border-indigo-200/60 hover:shadow-md hover:ring-indigo-500/[0.08]"
                  )}
                >
                  <div
                    className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r opacity-95", row.gradient)}
                    aria-hidden
                  />
                  <div className="flex items-start gap-3.5">
                    <div
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105",
                        row.iconRing
                      )}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{row.label}</dt>
                      <dd className="mt-1.5 text-[15px] font-semibold leading-snug text-slate-900 line-clamp-2" title={row.value}>
                        {row.value}
                      </dd>
                    </div>
                  </div>
                </div>
              );
            })}
          </dl>
        </div>
      </section>

      {/* LEADS — same shell as analytics chart panels */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
                <Database className="w-5 h-5 text-indigo-600" />
              </span>
              Leads generated
              {leadsTotal > 0 && (
                <span className="ml-1 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold tabular-nums">
                  {leadsTotal} total
                </span>
              )}
            </h2>
            <div className="flex items-center gap-2 sm:ml-2">
              {leadsLoading && <Spinner className="w-4 h-4 text-indigo-500" />}
              {!isTerminal && (
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide animate-pulse">
                  Live updating
                </span>
              )}
            </div>
          </div>

          <ExportButton
            selectedKeys={selectedKeys}
            exportAllFromDb={selectedViaAll}
            excludedKeys={excludedKeys}
            jobId={params.id}
          />
        </div>

        <div className="relative bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden min-h-[400px]">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

          {leadsLoading && leads.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/60 backdrop-blur-[2px] z-10">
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
            <div className="flex flex-col items-center justify-center py-28 px-6 text-slate-400">
              <div className="w-20 h-20 bg-gradient-to-br from-slate-50 to-indigo-50/50 rounded-2xl flex items-center justify-center mb-5 border border-dashed border-slate-200 shadow-inner">
                <Search className="w-10 h-10 text-slate-300" />
              </div>
              <p className="text-lg font-bold text-slate-600">No leads collected yet</p>
              <p className="text-sm mt-1 text-slate-500 text-center max-w-sm">
                This job hasn&apos;t discovered any profile matches yet.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
