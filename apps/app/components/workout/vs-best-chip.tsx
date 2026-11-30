import { Lightning } from "@phosphor-icons/react";
import { round1 } from "@/lib/workout-session";

// The live "vs best" gentle chip shown on the active set.
export function VsBestChip({ delta }: { delta: number | null }) {
  if (delta === null) return null;
  const rounded = round1(delta);
  if (rounded === 0) return null;
  if (rounded > 0) {
    return (
      <span className="flex items-center gap-1 rounded-full bg-gentle/10 px-2.5 py-1.5">
        <Lightning weight="fill" className="size-3 text-gentle" />
        <span className="mono-label text-label text-gentle-lite">
          +{rounded} vs BEST
        </span>
      </span>
    );
  }
  return (
    <span className="mono-label rounded-full bg-muted px-2.5 py-1.5 text-label tabular-nums text-muted-foreground">
      {rounded}
    </span>
  );
}
