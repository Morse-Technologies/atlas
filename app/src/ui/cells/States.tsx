import type { ReactNode } from "react";
import { EmptyNotice, ErrorNotice } from "ravennight/src/components/molecules/Notice";
import { cn } from "@/lib/cn";
import { Skeleton } from "@/ui/atoms";

/** An empty block keeps its frame and says one sentence, plus the next step if there is one. */
export function EmptyState({ className, ...props }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return <EmptyNotice {...props} className={cn("col-span-full", className)} />;
}

/** An error lives inside the block that failed: what failed, and a retry. */
export function ErrorState({ what, onRetry, className }: { what: string; onRetry?: () => void; className?: string }) {
  return (
    <ErrorNotice onRetry={onRetry} className={cn("!bg-[var(--pill-negative-bg)] !text-[var(--pill-negative-ink)]", className)}>
      Couldn&apos;t load {what}. Check that the Atlas server is reachable.
    </ErrorNotice>
  );
}

/** Loading keeps the final layout: flat bars at their real size, rows at their real pitch. */
export function LoadingRows({ rows = 5, pitch = "h-12", className }: { rows?: number; pitch?: string; className?: string }) {
  return (
    <div aria-busy="true" aria-label="Loading" className={cn("divide-y divide-rule", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cn("flex items-center gap-4", pitch)}>
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 flex-1 max-w-80" />
          <Skeleton className="ml-auto h-3.5 w-16" />
        </div>
      ))}
    </div>
  );
}
