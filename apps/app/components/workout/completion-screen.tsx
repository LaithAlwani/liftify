import { Check, FlagCheckered } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fmtDuration } from "@/lib/workout-session";

export type CompletionStats = {
  exercises: number;
  sets: number;
  durationSec?: number;
};

const statValueStyles = "font-display text-2xl font-black tabular-nums";
const statLabelStyles = "mono-label text-label text-muted-foreground";

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className={statValueStyles}>{value}</span>
      <span className={statLabelStyles}>{label}</span>
    </div>
  );
}

// Shown after a brand-new workout is saved, in place of the logging UI.
export function CompletionScreen({
  workoutName,
  stats,
  onDone,
}: {
  workoutName: string;
  stats: CompletionStats;
  onDone: () => void;
}) {
  return (
    <div className="flex min-h-full flex-col items-center px-5 py-10 sm:px-8">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-accent/15 text-accent">
            <FlagCheckered weight="fill" className="size-8" />
          </span>
          <h1 className="font-display text-3xl font-black uppercase italic tracking-tight">
            Workout complete
          </h1>
          <p className={statLabelStyles}>{workoutName}</p>
        </div>

        <Card className="p-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <Stat
              value={stats.exercises}
              label={stats.exercises === 1 ? "EXERCISE" : "EXERCISES"}
            />
            <Stat value={stats.sets} label={stats.sets === 1 ? "SET" : "SETS"} />
            <Stat
              value={stats.durationSec ? fmtDuration(stats.durationSec) : "—"}
              label="DURATION"
            />
          </div>
        </Card>

        <Button variant="display" size="lg" onClick={onDone} className="w-full">
          <Check weight="bold" className="size-5" />
          Done
        </Button>
      </div>
    </div>
  );
}
