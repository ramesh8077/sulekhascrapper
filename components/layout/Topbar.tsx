"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Bell, User, Search as SearchIcon, Menu, LogOut, Briefcase, CheckCircle2, XCircle, Loader2 } from "lucide-react";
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

/**
 * [UI-TOPBAR] Modern white top bar for the dashboard.
 */
export function Topbar({ user, sidebarOpen = false, onMenuClick }: TopbarProps) {
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentJobs, setRecentJobs] = useState<JobNotification[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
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

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
      logout();
      window.location.href = "/login";
    } catch (e) {}
    setOpen(false);
  };

  const displayName = user?.name || "Admin User";

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between sticky top-0 z-30">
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

        <div className="max-w-md w-full relative hidden sm:block">
          <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search leads, jobs, or category..."
            className="w-full pl-10 pr-4 py-2 bg-slate-100 border-transparent rounded-lg text-sm focus:bg-white focus:border-indigo-500/30 focus:ring-0 transition-all"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className={`p-2 rounded-lg transition-colors relative ${notifOpen ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50"}`}
            aria-expanded={notifOpen}
            aria-haspopup="true"
          >
            <Bell className="w-5 h-5" />
            {recentJobs.some((j) => j.status === "running") && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-indigo-500 rounded-full border-2 border-white animate-pulse" />
            )}
          </button>
          {notifOpen && (
            <div
              className="absolute right-0 top-full mt-2 w-80 max-h-[360px] bg-white rounded-xl border border-slate-200 shadow-lg z-50 animate-in fade-in slide-in-from-top-2 duration-200 flex flex-col"
              role="dialog"
              aria-label="Notifications"
            >
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between shrink-0">
                <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
                <Link
                  href="/dashboard/jobs"
                  className="text-xs font-medium text-indigo-600 hover:underline"
                  onClick={() => setNotifOpen(false)}
                >
                  View all
                </Link>
              </div>
              <div className="overflow-y-auto min-h-0 flex-1">
                {notifLoading ? (
                  <div className="flex items-center justify-center py-8 text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : recentJobs.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-500">
                    No recent jobs. Start an extraction to see updates here.
                  </div>
                ) : (
                  <ul className="py-2">
                    {recentJobs.map((job) => (
                      <li key={job.id}>
                        <Link
                          href={`/dashboard/jobs/${job.id}`}
                          onClick={() => setNotifOpen(false)}
                          className="flex items-start gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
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
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {job.keyword || "Bulk extraction"}
                            </p>
                            <p className="text-xs text-slate-500">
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

        <div className="relative pl-4 border-l border-slate-200" ref={menuRef}>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="flex items-center gap-3 hover:opacity-90 transition-opacity rounded-lg"
            aria-expanded={open}
            aria-haspopup="true"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-900">{displayName}</p>
              <p className="text-xs text-slate-500 capitalize">{user?.role || "Administrator"}</p>
            </div>
            <div className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center border border-slate-200 overflow-hidden shrink-0">
              <User className="w-5 h-5 text-slate-400" />
            </div>
          </button>

          {open && (
            <div
              className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-lg py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200"
              role="menu"
            >
              <div className="px-4 py-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{displayName}</p>
                    <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                  </div>
                </div>
              </div>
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
