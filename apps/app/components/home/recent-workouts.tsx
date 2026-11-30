import Link from "next/link";
import { Barbell } from "@phosphor-icons/react";
import { EmptyState } from "@/components/ui/empty-state";
import { weekdayLabel } from "@/lib/date";

const RECENT_COUNT = 4;

type RecentWorkout = {
  _id: string;
  name: string;
  date: number;
  durationSec?: number;
  exercises: { name: string }[];
};

// Compact session length for the list: "45m" or "1.2h".
function fmtTime(sec: number) {
  if (sec < 3600) return `${Math.round(sec / 60)}m`;
  return `${(sec / 3600).toFixed(1)}h`;
}

export function RecentWorkouts({ workouts }: { workouts: RecentWorkout[] }) {
  const recentWorkouts = workouts.slice(0, RECENT_COUNT);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold">Recent workouts</h2>
        {workouts.length > 0 && (
          <Link
            href="/history"
            className="flex min-h-11 items-center text-sm font-semibold text-accent hover:underline"
          >
            All workouts
          </Link>
        )}
      </div>

      {recentWorkouts.length === 0 ? (
        <EmptyState
          icon={<Barbell weight="fill" className="size-5" />}
          title="No workouts yet"
          description="Start a workout from the Today tab and it will show up here."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {recentWorkouts.map((workout, index) => {
            const exerciseNames = workout.exercises
              .map((exercise) => exercise.name)
              .join(" · ");
            const accentBar = index === 0 ? "bg-accent" : "bg-steel";
            return (
              <li key={workout._id} className="min-w-0">
                <Link
                  href={`/workout/${workout._id}`}
                  className="flex items-center gap-3.5 rounded-card border border-border bg-card px-4 py-3.5 transition-colors hover:border-border-strong"
                >
                  <span className={`w-[3px] self-stretch rounded-full ${accentBar}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-base font-semibold">
                      {workout.name}
                    </span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {exerciseNames}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-label-lg text-bright">
                      {weekdayLabel(workout.date)}
                    </span>
                    {workout.durationSec ? (
                      <span className="text-label text-dim">
                        {fmtTime(workout.durationSec)}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
