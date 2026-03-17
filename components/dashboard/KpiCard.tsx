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

/**
 * [UI] Premium KPI card component with icons and trends.
 */
export function KpiCard({ title, value, icon: Icon, color, trend, description }: KpiCardProps) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group overflow-hidden relative">
      <div className="flex justify-between items-start relative z-10">
        <div>
          <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{title}</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">{value}</h3>
          
          {trend && (
            <div className="flex items-center gap-1.5 mt-2">
              <span className={cn(
                "text-xs font-bold px-1.5 py-0.5 rounded-md",
                trend.startsWith('+') ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-700"
              )}>
                {trend}
              </span>
              <span className="text-[10px] text-slate-400 font-medium">vs last month</span>
            </div>
          )}
        </div>
        
        <div className={cn("p-2.5 rounded-xl border", colorMap[color])}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      
      {/* Decorative background element */}
      <div className={cn(
        "absolute -right-4 -bottom-4 w-24 h-24 rounded-full opacity-[0.03] group-hover:scale-125 transition-transform duration-500",
        color === 'indigo' ? "bg-indigo-600" :
        color === 'emerald' ? "bg-emerald-600" :
        color === 'amber' ? "bg-amber-600" :
        color === 'rose' ? "bg-rose-600" : "bg-slate-600"
      )} />
    </div>
  );
}
