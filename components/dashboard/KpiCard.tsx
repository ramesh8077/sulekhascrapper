import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color: 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';
  trend?: string;
  description?: string;
}

const colorMap = {
  indigo: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
  emerald: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  amber: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  rose: "bg-rose-500/10 text-rose-600 border-rose-500/20",
  slate: "bg-slate-500/10 text-slate-600 border-slate-500/20",
};

const glowMap = {
  indigo: "group-hover:shadow-indigo-500/20",
  emerald: "group-hover:shadow-emerald-500/20",
  amber: "group-hover:shadow-amber-500/20",
  rose: "group-hover:shadow-rose-500/20",
  slate: "group-hover:shadow-slate-500/20",
};

export function KpiCard({ title, value, icon: Icon, color, trend, description }: KpiCardProps) {
  const isPositive = trend?.startsWith('+');

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl p-6",
        "bg-white/80 backdrop-blur-xl border border-slate-200/70",
        "shadow-sm transition-all duration-300",
        "hover:-translate-y-1 hover:shadow-xl",
        "group",
        glowMap[color]
      )}
    >
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white via-white/60 to-transparent opacity-60 pointer-events-none" />

      <div className="flex justify-between items-start relative z-10">
        <div>
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest">
            {title}
          </p>

          <h3 className="text-3xl font-bold text-slate-900 mt-2 tracking-tight">
            {value}
          </h3>

          {/* {trend && (
            <div className="flex items-center gap-2 mt-3">
              <span
                className={cn(
                  "text-xs font-semibold px-2 py-0.5 rounded-md transition",
                  isPositive
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-rose-100 text-rose-700"
                )}
              >
                {trend}
              </span>

              <span className="text-[11px] text-slate-400 font-medium">
                vs last month
              </span>
            </div>
          )} */}

          {description && (
            <p className="text-xs text-slate-400 mt-2">
              {description}
            </p>
          )}
        </div>

        {/* Icon */}
        <div
          className={cn(
            "p-3 rounded-xl border transition-all duration-300",
            "group-hover:scale-110 group-hover:rotate-3",
            colorMap[color]
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {/* Decorative radial glow */}
      <div
        className={cn(
          "absolute -right-6 -bottom-6 w-28 h-28 rounded-full blur-2xl opacity-10",
          "transition-all duration-500 group-hover:scale-150",
          color === 'indigo'
            ? "bg-indigo-500"
            : color === 'emerald'
            ? "bg-emerald-500"
            : color === 'amber'
            ? "bg-amber-500"
            : color === 'rose'
            ? "bg-rose-500"
            : "bg-slate-500"
        )}
      />

      {/* Subtle noise texture (optional premium feel) */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.03] bg-[url('/noise.png')]" />
    </div>
  );
}