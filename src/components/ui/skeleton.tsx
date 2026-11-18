import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-sm border border-border/50 bg-surface-raised",
        className,
      )}
    />
  );
}

export function TripCardSkeleton() {
  return (
    <div className="rounded-md border border-border bg-surface p-4">
      <div className="grid gap-4 md:grid-cols-12 md:items-center">
        <div className="space-y-2 md:col-span-3">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="space-y-2 md:col-span-6">
          <Skeleton className="h-6 w-72" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="flex items-center justify-between gap-4 md:col-span-3 md:flex-col md:items-end">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-11 w-32" />
        </div>
      </div>
    </div>
  );
}
