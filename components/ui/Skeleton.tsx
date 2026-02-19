import { cn } from "@/lib/utils";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
  rounded?: "sm" | "md" | "lg" | "full";
}

export function Skeleton({ className, width, height, rounded = "md", style, ...props }: SkeletonProps) {
  const roundedMap = { sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg", full: "rounded-full" };
  return (
    <div
      className={cn("skeleton", roundedMap[rounded], className)}
      style={{ width, height, ...style }}
      {...props}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-card border border-border rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-3">
        <Skeleton width={40} height={40} rounded="full" />
        <div className="flex-1 space-y-2">
          <Skeleton height={14} className="w-3/4" />
          <Skeleton height={12} className="w-1/2" />
        </div>
      </div>
      <Skeleton height={12} className="w-full" />
      <Skeleton height={12} className="w-5/6" />
      <Skeleton height={12} className="w-4/6" />
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} height={14} className="flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          {Array.from({ length: cols }).map((_, j) => (
            <Skeleton key={j} height={14} className="flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonStatCard() {
  return (
    <div className="bg-card border border-border rounded-xl p-6 space-y-3">
      <div className="flex items-center justify-between">
        <Skeleton height={14} className="w-24" />
        <Skeleton width={36} height={36} rounded="lg" />
      </div>
      <Skeleton height={32} className="w-32" />
      <Skeleton height={12} className="w-20" />
    </div>
  );
}
