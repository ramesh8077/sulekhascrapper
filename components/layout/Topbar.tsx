"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Bell, User, Menu, LogOut, Briefcase, CheckCircle2, XCircle, Loader2, ChevronDown, Settings, Sparkles, Activity, Orbit } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { api } from "@/lib/api";

interface TopbarProps {
  user: any;
  sidebarOpen?: boolean;
  onMenuClick?: () => void;
}

interface JobNotification {
  id: number;
  keyword?: string;
  status: string;
  leads_collected: number;
  created_at: string;
}

const TOPBAR_QUOTES = [
  { text: "Data speaks, we scrape.", accent: "scrape." },
  { text: "Turning leads into insights.", accent: "insights." },
  { text: "Automation meets information.", accent: "information." },
  { text: "Scrape smart, act faster.", accent: "faster." },
  { text: "Every pin code tells a story.", accent: "pin code" },
  { text: "Lead the way with data.", accent: "data." },
  { text: "Small script, big results.", accent: "big results." },
  { text: "Data never sleeps, neither do we.", accent: "never sleeps" },
];

/**
 * [UI-TOPBAR] Modern white top bar for the dashboard.
 */
export function Topbar({ user, sidebarOpen = false, onMenuClick }: TopbarProps) {
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentJobs, setRecentJobs] = useState<JobNotification[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [quoteVisible, setQuoteVisible] = useState(true);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (open || notifOpen) document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [open, notifOpen]);

  useEffect(() => {
    if (!notifOpen) return;
    setNotifLoading(true);
    api
      .get<{ jobs: JobNotification[] }>("/jobs?page=1&size=5")
      .then((res) => setRecentJobs(res.data.jobs ?? []))
      .catch(() => setRecentJobs([]))
      .finally(() => setNotifLoading(false));
  }, [notifOpen]);

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteVisible(false);
      setTimeout(() => {
        setQuoteIndex((prev) => (prev + 1) % TOPBAR_QUOTES.length);
        setQuoteVisible(true);
      }, 250);
    }, 7000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const syncProfileImage = () => {
      const image = window.localStorage.getItem("profile-image-data");
      setProfileImage(image);
    };

    syncProfileImage();
    window.addEventListener("storage", syncProfileImage);
    window.addEventListener("focus", syncProfileImage);
    return () => {
      window.removeEventListener("storage", syncProfileImage);
      window.removeEventListener("focus", syncProfileImage);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (e) {
      console.warn("Logout API failed, proceeding with local sign out.");
    }
    logout();
    window.location.assign("/");
    setOpen(false);
  };

  const displayName = user?.name || "Admin User";
  const activeQuote = TOPBAR_QUOTES[quoteIndex];
  const quoteParts = activeQuote.text.split(activeQuote.accent);

  return (
    <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 md:px-6 lg:px-7 flex items-center justify-between sticky top-0 z-30 shadow-[0_1px_0_rgba(15,23,42,0.04)]">
      <div className="flex items-center gap-4 flex-1">
        {onMenuClick && !sidebarOpen && (
          <button
            type="button"
            onClick={onMenuClick}
            className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="max-w-6xl w-full hidden sm:flex items-center -ml-7">
          <div className="relative w-full py-2.5 pl-4 pr-5 rounded-xl border border-indigo-100/80 bg-gradient-to-r from-slate-50 via-indigo-50/70 to-fuchsia-50/50 overflow-hidden shadow-sm">
            <div className="pointer-events-none absolute inset-y-0 right-0 w-36 bg-gradient-to-l from-indigo-100/30 to-transparent" />
            <div className="pointer-events-none absolute -right-3 -top-2 h-10 w-10 rounded-full bg-indigo-400/15 blur-xl" />
            <div className="pointer-events-none absolute -left-2 bottom-0 h-8 w-8 rounded-full bg-fuchsia-400/15 blur-lg" />
            <div className="pointer-events-none absolute right-3 top-1.5 flex items-center gap-1.5 text-indigo-400/80">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              <Orbit className="h-3.5 w-3.5 animate-spin-slow" />
              <Activity className="h-3.5 w-3.5 animate-float" />
            </div>
            <p
              className={`relative flex items-center gap-2 text-lg md:text-xl leading-tight font-bold text-slate-700 whitespace-nowrap transition-all duration-300 ${
                quoteVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"
              }`}
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-indigo-200/80 bg-white/80 text-indigo-500 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              </span>
              {quoteParts[0]}
              <span className="text-indigo-600 font-semibold">{activeQuote.accent}</span>
              {quoteParts[1]}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className={`group relative inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-300 ${
              notifOpen
                ? "border-indigo-200 bg-gradient-to-br from-indigo-50 to-fuchsia-50/80 text-indigo-600 shadow-sm shadow-indigo-500/15"
                : "border-slate-200/80 bg-white text-slate-500 shadow-sm hover:border-indigo-200 hover:bg-gradient-to-br hover:from-slate-50 hover:to-indigo-50/70 hover:text-indigo-600 hover:shadow-md hover:shadow-indigo-500/10"
            }`}
            aria-expanded={notifOpen}
            aria-haspopup="true"
          >
            <span className="pointer-events-none absolute inset-0 rounded-xl bg-indigo-400/0 transition-colors duration-300 group-hover:bg-indigo-400/5" />
            <Bell className={`relative h-5 w-5 transition-transform duration-300 ${notifOpen ? "scale-105" : "group-hover:scale-105"}`} />
            {recentJobs.some((j) => j.status === "running") && (
              <>
                <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 animate-pulse" />
                <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-400/60 animate-ping" />
              </>
            )}
          </button>
          {notifOpen && (
            <div
              className="absolute right-0 top-full z-50 mt-2 flex max-h-[360px] w-80 flex-col overflow-hidden rounded-2xl border border-indigo-400/25 bg-gradient-to-b from-slate-900/95 via-slate-900/95 to-indigo-950/90 text-slate-100 shadow-2xl shadow-indigo-950/35 ring-1 ring-white/10 backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-200"
              role="dialog"
              aria-label="Notifications"
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0">
                <h3 className="text-sm font-semibold text-white">Notifications</h3>
                <Link
                  href="/dashboard/jobs"
                  className="text-xs font-medium text-indigo-300 hover:text-indigo-200 hover:underline transition-colors"
                  onClick={() => setNotifOpen(false)}
                >
                  View all
                </Link>
              </div>
              <div className="overflow-y-auto min-h-0 flex-1">
                {notifLoading ? (
                  <div className="flex items-center justify-center py-8 text-slate-300">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : recentJobs.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-300">
                    No recent jobs. Start an extraction to see updates here.
                  </div>
                ) : (
                  <ul className="py-2">
                    {recentJobs.map((job) => (
                      <li key={job.id}>
                        <Link
                          href={`/dashboard/jobs/${job.id}`}
                          onClick={() => setNotifOpen(false)}
                          className="flex items-start gap-3 px-4 py-2.5 hover:bg-white/10 transition-colors border-b border-white/10 last:border-0"
                        >
                          <span className="mt-0.5 shrink-0">
                            {job.status === "completed" && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                            {job.status === "failed" && <XCircle className="w-4 h-4 text-rose-500" />}
                            {(job.status === "running" || job.status === "pending") && (
                              <Loader2 className="w-4 h-4 text-indigo-500 animate-spin" />
                            )}
                            {!["completed", "failed", "running", "pending"].includes(job.status) && (
                              <Briefcase className="w-4 h-4 text-slate-400" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-100 truncate">
                              {job.keyword || "Bulk extraction"}
                            </p>
                            <p className="text-xs text-slate-300">
                              {job.status === "completed" && `${job.leads_collected} leads · Completed`}
                              {job.status === "failed" && "Failed"}
                              {job.status === "running" && "Running…"}
                              {job.status === "pending" && "Queued"}
                              {!["completed", "failed", "running", "pending"].includes(job.status) && job.status}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative pl-4 border-l border-slate-200 sm:min-w-[220px]" ref={menuRef}>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className={`group flex w-full items-center justify-end gap-3 rounded-xl border px-3 py-1.5 transition-all ${
              open
                ? "border-indigo-200 bg-indigo-50/60 shadow-sm"
                : "border-transparent hover:border-slate-200 hover:bg-slate-50"
            }`}
            aria-expanded={open}
            aria-haspopup="true"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-900 truncate max-w-[140px]">{displayName}</p>
              <p className="text-[11px] text-slate-500 capitalize">{user?.role || "Administrator"}</p>
            </div>
            <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden shrink-0 border border-indigo-200 bg-gradient-to-br from-indigo-100 via-violet-100 to-cyan-100 shadow-sm">
              {profileImage ? (
                <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5 text-indigo-600" />
              )}
            </div>
            <ChevronDown
              className={`hidden sm:block w-4 h-4 text-slate-400 transition-transform ${
                open ? "rotate-180 text-indigo-500" : "group-hover:text-slate-600"
              }`}
            />
          </button>

          {open && (
            <div
              className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200"
              role="menu"
            >
              <div className="px-4 py-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-indigo-200 bg-gradient-to-br from-indigo-100 via-violet-100 to-cyan-100">
                    {profileImage ? (
                      <img src={profileImage} alt="Profile" className="w-full h-full object-cover rounded-full" />
                    ) : (
                      <User className="w-5 h-5 text-indigo-600" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{displayName}</p>
                    <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                  </div>
                </div>
              </div>
              <Link
                href="/dashboard/settings"
                className="w-full flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <Settings className="w-4 h-4 shrink-0" />
                Account Settings
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                role="menuitem"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
