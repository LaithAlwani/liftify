"use client";

import { useEffect, useRef } from "react";
import { Trophy, X } from "@phosphor-icons/react";
import type { PR } from "@/lib/prs";

// How long the "new personal best" note stays before hiding itself.
const AUTO_DISMISS_MS = 4000;

function headlineFor(recordCount: number) {
  return recordCount === 1
    ? "New personal best!"
    : `${recordCount} new personal bests!`;
}

function formatPR(pr: PR, unit: string) {
  if (pr.type === "reps") return `${pr.value} reps`;
  const suffix = pr.type === "strength" ? " (estimated max)" : "";
  return `${pr.value} ${unit}${suffix}`;
}

// A calm, non-blocking note shown when a completed set beats a personal best.
// It sits at the top of the screen and fades away so logging never stops.
export function Celebration({
  unit,
  prs,
  onDismiss,
}: {
  unit: string;
  prs: PR[];
  onDismiss: () => void;
}) {
  // The parent re-renders every rest-timer tick, so keep the latest callback in
  // a ref instead of restarting the countdown on each render.
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    const timeoutId = setTimeout(() => onDismissRef.current(), AUTO_DISMISS_MS);
    return () => clearTimeout(timeoutId);
  }, [prs]);

  const firstRecord = prs[0];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-[max(4.5rem,calc(env(safe-area-inset-top)+4rem))] z-[80] px-4 md:left-64 md:top-6"
    >
      <div className="animate-rise-in mx-auto flex max-w-md items-center gap-3 rounded-card border border-gentle/40 bg-card p-3 pr-2 shadow-pop">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gentle/15 text-gentle">
          <Trophy weight="fill" className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground">{headlineFor(prs.length)}</p>
          {firstRecord && (
            <p className="truncate text-sm text-muted-foreground">
              {firstRecord.name}: {formatPR(firstRecord, unit)} (was{" "}
              {firstRecord.previous})
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="size-5" />
        </button>
      </div>
    </div>
  );
}
