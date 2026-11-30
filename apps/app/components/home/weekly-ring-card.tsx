import { Flame } from "@phosphor-icons/react";
import { ProgressRing } from "@/components/ui/progress-ring";

const cardStyles = "flex items-center gap-5 rounded-card border border-border bg-card p-5";

function encouragementFor(done: number, goal: number) {
  if (done === 0) return "A fresh week. One workout is a great start.";
  if (done >= goal) return "Weekly goal reached. Lovely work!";
  const left = goal - done;
  return `${left} more to hit your goal. You've got this.`;
}

// Weekly progress at a glance: a ring for "X of Y workouts" plus the streak.
export function WeeklyRingCard({
  workoutsThisWeek,
  weeklyGoal,
  streakDays,
}: {
  workoutsThisWeek: number;
  weeklyGoal: number;
  streakDays: number;
}) {
  return (
    <section aria-label="This week" className={cardStyles}>
      <ProgressRing
        value={workoutsThisWeek}
        max={weeklyGoal}
        size={104}
        stroke={10}
        label={workoutsThisWeek}
        sublabel={`of ${weeklyGoal}`}
      />
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-xl font-bold">This week</h2>
        <p className="mt-1 text-base text-muted-foreground">
          {workoutsThisWeek} of {weeklyGoal} workouts done
        </p>
        <p className="mt-1 text-sm text-bright">
          {encouragementFor(workoutsThisWeek, weeklyGoal)}
        </p>
        {streakDays > 0 && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gentle/10 px-3 py-1 text-sm font-medium text-gentle-lite">
            <Flame weight="fill" className="size-4" />
            {streakDays}-day streak
          </p>
        )}
      </div>
    </section>
  );
}
