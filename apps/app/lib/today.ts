// Pure helpers for the Today screen.

// Rough beginner pace: a set plus its rest takes about a minute and a half.
const MINUTES_PER_SET = 1.5;
const MOVING_AVERAGE_DAYS = 7;

type PlanSummary = {
  _id: string;
  name: string;
  createdAt: number;
  exercises: { sets: unknown[] }[];
};

type WorkoutSummary = { name: string; date: number };

// Rotate through your plans: suggest the one after the plan you did most
// recently (plans are ordered oldest-first, like "Day 1, Day 2, ...").
export function pickUpNextPlan<Plan extends PlanSummary>(
  plans: Plan[],
  workouts: WorkoutSummary[],
): Plan | null {
  if (plans.length === 0) return null;
  const plansInOrder = [...plans].sort((a, b) => a.createdAt - b.createdAt);
  const latestWorkout = [...workouts].sort((a, b) => b.date - a.date)[0];
  if (!latestWorkout) return plansInOrder[0];

  const lastPlanIndex = plansInOrder.findIndex(
    (plan) => plan.name.trim().toLowerCase() === latestWorkout.name.trim().toLowerCase(),
  );
  if (lastPlanIndex === -1) return plansInOrder[0];
  return plansInOrder[(lastPlanIndex + 1) % plansInOrder.length];
}

export function estimatePlanMinutes(plan: PlanSummary) {
  const totalSets = plan.exercises.reduce(
    (sum, exercise) => sum + exercise.sets.length,
    0,
  );
  return Math.max(5, Math.round((totalSets * MINUTES_PER_SET) / 5) * 5);
}

type WeightEntry = { date: number; weight: number };

// Smooth daily ups and downs with a trailing 7-entry average, so normal water
// weight swings don't look like setbacks. Returns oldest → newest.
export function movingAverageWeights(entries: WeightEntry[]) {
  const oldestFirst = [...entries].sort((a, b) => a.date - b.date);
  return oldestFirst.map((entry, index) => {
    const windowStart = Math.max(0, index - MOVING_AVERAGE_DAYS + 1);
    const windowEntries = oldestFirst.slice(windowStart, index + 1);
    const average =
      windowEntries.reduce((sum, windowEntry) => sum + windowEntry.weight, 0) /
      windowEntries.length;
    return { date: entry.date, weight: Math.round(average * 10) / 10 };
  });
}

// A friendly line that changes with the time of day.
export function greetingFor(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
