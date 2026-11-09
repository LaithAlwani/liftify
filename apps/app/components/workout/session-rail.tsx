import type { ReactNode } from "react";
import { Barbell, Trophy } from "@phosphor-icons/react";
import { RailStat } from "@/components/workout/rail-stat";
import { fmtDuration } from "@/lib/workout-session";

// Desktop-only right column: session clock, live stats, plate calculator and
// (as children) the start/finish/discard buttons.
export function SessionRail({
  workoutStarted,
  running,
  paused,
  elapsedSec,
  volume,
  setsDone,
  newPrCount,
  onToggleClock,
  onOpenPlateCalculator,
  children,
}: {
  workoutStarted: boolean;
  running: boolean;
  paused: boolean;
  elapsedSec: number | null;
  volume: number;
  setsDone: number;
  newPrCount: number;
  onToggleClock: () => void;
  onOpenPlateCalculator: () => void;
  children: ReactNode;
}) {
  const clockTitle = !workoutStarted
    ? "Start the workout to run the clock"
    : paused
      ? "Resume timer"
      : "Pause timer";
  const dotStyles = running
    ? "animate-pulse-dot bg-accent"
    : workoutStarted
      ? "bg-accent"
      : "bg-dim";

  return (
    <aside className="hidden w-[250px] shrink-0 flex-col gap-4 bg-surface-2 px-5 py-6 md:flex">
      <button
        type="button"
        onClick={workoutStarted ? onToggleClock : undefined}
        disabled={!workoutStarted}
        title={clockTitle}
        className="rounded-card border border-border-strong bg-card px-4 py-5 text-center transition-colors enabled:hover:bg-muted"
      >
        <span className="mb-2 flex items-center justify-center gap-2">
          <span className={`size-2 rounded-full ${dotStyles}`} />
          <span className="mono-label text-label text-muted-foreground">
            {paused ? "PAUSED" : "SESSION"}
          </span>
        </span>
        <span className="block font-mono text-4xl font-semibold tabular-nums text-accent">
          {fmtDuration(elapsedSec ?? 0)}
        </span>
      </button>

      <div className="flex flex-col gap-2.5">
        <RailStat label="VOLUME" value={volume.toLocaleString()} />
        <RailStat label="SETS DONE" value={setsDone} />
        <RailStat
          label="NEW PR"
          value={newPrCount}
          spark
          icon={<Trophy weight="fill" className="size-3" />}
        />
      </div>

      <button
        type="button"
        onClick={onOpenPlateCalculator}
        className="mono-label flex w-full items-center justify-center gap-2 rounded-field border border-border-strong bg-card px-4 py-3 text-label-lg text-bright transition-colors hover:bg-muted"
      >
        <Barbell className="size-4" />
        PLATE CALC
      </button>

      <div className="mt-auto flex flex-col gap-3">{children}</div>
    </aside>
  );
}
