import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Reusable Spinner component for loading states.
 */
export function Spinner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-spin rounded-full border-2 border-current border-t-transparent",
        className
      )}
      role="status"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
}
