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
];

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

/**
 * [UI-SIDEBAR] Sidebar with blue/green accent theme.
 */
export function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (e) {
      console.warn("Logout API failed, proceeding with local sign out.");
    }
    logout();
    window.location.assign("/login");
    onClose?.();
  };

  return (
    <aside
      className={cn(
        "w-64 md:w-80 flex flex-col h-full shrink-0 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-800 border-r border-slate-700/60 z-50",
        mobileOpen
          ? "flex fixed inset-y-0 left-0 md:relative md:z-auto md:inset-auto animate-in fade-in duration-200"
          : "hidden"
      )}
    >
      {/* Logo + close (mobile & desktop) */}
      <div className="p-5 border-b border-slate-700/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 ring-2 ring-white/10 shrink-0">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <span className="text-lg font-bold text-white tracking-tight block truncate">
              Sulekha Ops
            </span>
            <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
              Lead Scraper
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg shrink-0 transition-colors"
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
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm shadow-emerald-500/5"
                  : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 border border-transparent"
              )}
            >
              <item.icon
                className={cn(
                  "w-5 h-5 shrink-0",
                  isActive ? "text-emerald-400" : "group-hover:text-cyan-400"
                )}
              />
              <span className="font-medium text-sm">{item.name}</span>
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-slate-700/60">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all duration-200"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          <span className="font-medium text-sm">Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
