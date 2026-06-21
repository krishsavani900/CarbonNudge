"use client";

/**
 * Skeleton loader components — shown while AI nudge / chart data is loading.
 */

export function NudgeCardSkeleton() {
  return (
    <div className="glass rounded-2xl p-6 space-y-4 quest-card-glow border border-green-500/10">
      {/* Header row */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="skeleton w-12 h-12 rounded-xl" />
          <div className="space-y-2">
            <div className="skeleton h-4 w-32 rounded" />
            <div className="skeleton h-3 w-16 rounded" />
          </div>
        </div>
        <div className="skeleton h-6 w-16 rounded-full" />
      </div>

      {/* Nudge text */}
      <div className="space-y-2">
        <div className="skeleton h-3 w-full rounded" />
        <div className="skeleton h-3 w-5/6 rounded" />
        <div className="skeleton h-3 w-4/6 rounded" />
      </div>

      {/* Action steps */}
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="skeleton w-5 h-5 rounded-full flex-shrink-0" />
            <div className="skeleton h-3 rounded" style={{ width: `${60 + i * 10}%` }} />
          </div>
        ))}
      </div>

      {/* Button */}
      <div className="skeleton h-10 w-full rounded-xl" />
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="glass rounded-2xl p-6 space-y-4">
      <div className="skeleton h-5 w-40 rounded" />
      <div className="skeleton h-48 w-full rounded-xl" />
      <div className="flex justify-between">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="skeleton h-3 w-7 rounded" />
        ))}
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="glass rounded-2xl p-5 space-y-3">
      <div className="skeleton h-4 w-24 rounded" />
      <div className="skeleton h-8 w-16 rounded" />
      <div className="skeleton h-3 w-32 rounded" />
    </div>
  );
}
