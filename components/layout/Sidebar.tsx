"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BarChart3,
  Briefcase,
  Shield,
  LogOut,
  Database,
  Settings,
  Bot,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Data Explorer", href: "/dashboard/data-explorer", icon: Database },
  { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { name: "Scraping Jobs", href: "/dashboard/jobs", icon: Briefcase },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const logout = useAuthStore((state) => state.logout);
  const isAssistantActive = pathname === "/dashboard/assistant";

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (e) {
      console.warn("Logout API failed, proceeding with local sign out.");
    }
    logout();
    window.location.assign("/");
    onClose?.();
  };

  return (
    <aside
      className={cn(
        "w-64 md:w-80 flex flex-col h-full shrink-0 z-50",
        "bg-gradient-to-b from-emerald-900 via-blue-900 to-indigo-900 border-r border-blue-700/50 shadow-[0_2px_10px_rgba(0,0,0,0.25)]",
        mobileOpen
          ? "flex fixed inset-y-0 left-0 md:relative md:z-auto md:inset-auto animate-in fade-in duration-200"
          : "hidden"
      )}
    >
      {/* Logo + close */}
      <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
            <Shield className="w-5 h-5 text-white" />
          </div>

          <div className="min-w-0">
            <span className="text-lg font-bold text-white tracking-tight block truncate">
              Sulekha Ops
            </span>
            <span className="text-[10px] font-medium text-blue-100/80 uppercase tracking-wider">
              Lead Scraper
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="p-2 text-blue-100/80 hover:text-white hover:bg-white/10 rounded-lg shrink-0 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group",
                isActive
                  ? "bg-white/15 text-white border border-white/20 shadow-sm"
                  : "text-blue-100/80 hover:text-white hover:bg-white/10 border border-transparent"
              )}
            >
              <item.icon
                className={cn(
                  "w-5 h-5 shrink-0",
                  isActive ? "text-emerald-300" : "group-hover:text-amber-200"
                )}
              />

              <span className="font-medium text-sm">{item.name}</span>

              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.6)]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* AI Assistant (above footer) */}
      <div className="px-3 pb-3">
        <Link
          href="/dashboard/assistant"
          className={cn(
            "w-full rounded-2xl border px-3 py-2.5 flex items-center gap-3 transition-all duration-200",
            isAssistantActive
              ? "bg-gradient-to-r from-violet-500/30 via-indigo-500/30 to-fuchsia-500/30 border-violet-300/40 text-white shadow-[0_8px_24px_rgba(99,102,241,0.32)]"
              : "bg-white/5 border-white/15 text-blue-100 hover:text-white hover:bg-white/10 hover:border-violet-300/40"
          )}
        >
          <span
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center shrink-0 border transition-all",
              isAssistantActive
                ? "bg-gradient-to-br from-violet-400 to-indigo-500 border-violet-200/50 shadow-[0_0_20px_rgba(139,92,246,0.6)]"
                : "bg-gradient-to-br from-violet-500/90 to-indigo-500/90 border-white/20 shadow-[0_0_14px_rgba(99,102,241,0.45)]"
            )}
          >
            <Bot className="w-5 h-5 text-white" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-none">Bot Assistant</p>
            <p className="text-[11px] mt-1 text-blue-100/80">Ask leads insights</p>
          </div>
        </Link>
      </div>
            
      {/* Footer */}
      <div className="p-3 border-t border-white/15">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-blue-100/85 hover:text-rose-100 hover:bg-rose-500/20 border border-transparent hover:border-rose-300/30 transition-all duration-200"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          <span className="font-medium text-sm">Sign Out</span>
        </button>
      </div>
    </aside>
  );
}