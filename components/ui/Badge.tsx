import React from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' | 'success' | string;
  className?: string;
}

/**
 * [UI] Atomic Badge component for statuses.
 */
export function Badge({ children, variant = 'pending', className }: BadgeProps) {
  const variants: Record<string, string> = {
    pending: "bg-slate-100 text-slate-600 border-slate-200",
    running: "bg-indigo-100 text-indigo-700 border-indigo-200 animate-pulse",
    completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
    success: "bg-emerald-100 text-emerald-700 border-emerald-200",
    failed: "bg-rose-100 text-rose-700 border-rose-200",
    cancelled: "bg-amber-100 text-amber-700 border-amber-200",
  };

  return (
    <span className={cn(
      "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
      variants[variant] || variants.pending,
      className
    )}>
      {children}
    </span>
  );
}
