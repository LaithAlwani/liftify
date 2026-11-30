// Personal milestones computed from workout history. Informational only, with
// no points or levels: just a record of how far you've come.

// Edit these to change which workout counts are celebrated.
const WORKOUT_COUNT_MILESTONES = [1, 5, 10, 25, 50, 100, 200];
const MAX_WEIGHT_MILESTONES = 3;

type MilestoneWorkout = {
  date: number;
  exercises: { name: string; sets: { reps: number; weight: number }[] }[];
};

export type Milestone = {
  id: string;
  title: string;
  date: number;
};

export type MilestoneSummary = {
  reached: Milestone[];
  // The next workout-count milestone, e.g. { target: 10, remaining: 3 }.
  next: { target: number; remaining: number } | null;
};

function titleForWorkoutCount(count: number) {
  return count === 1 ? "First workout completed" : `${count} workouts completed`;
}

function heaviestSet(sets: { weight: number }[]) {
  return sets.reduce((heaviest, set) => Math.max(heaviest, set.weight), 0);
}

export function computeMilestones(
  workouts: MilestoneWorkout[],
  unit: string,
): MilestoneSummary {
  const oldestFirst = [...workouts].sort((a, b) => a.date - b.date);

  const countMilestones: Milestone[] = WORKOUT_COUNT_MILESTONES.filter(
    (count) => oldestFirst.length >= count,
  ).map((count) => ({
    id: `count-${count}`,
    title: titleForWorkoutCount(count),
    date: oldestFirst[count - 1].date,
  }));

  // For each exercise, compare the first weight you used with your heaviest.
  const weightJourneys = new Map<
    string,
    { name: string; firstWeight: number; bestWeight: number; bestDate: number }
  >();
  for (const workout of oldestFirst) {
    for (const exercise of workout.exercises) {
      const heaviestToday = heaviestSet(exercise.sets);
      if (heaviestToday <= 0) continue;
      const key = exercise.name.toLowerCase();
      const journey = weightJourneys.get(key);
      if (!journey) {
        weightJourneys.set(key, {
          name: exercise.name,
          firstWeight: heaviestToday,
          bestWeight: heaviestToday,
          bestDate: workout.date,
        });
      } else if (heaviestToday > journey.bestWeight) {
        journey.bestWeight = heaviestToday;
        journey.bestDate = workout.date;
      }
    }
  }

  const weightMilestones: Milestone[] = [...weightJourneys.values()]
    .filter((journey) => journey.bestWeight > journey.firstWeight)
    .sort((a, b) => b.bestDate - a.bestDate)
    .slice(0, MAX_WEIGHT_MILESTONES)
    .map((journey) => ({
      id: `weight-${journey.name}`,
      title: `Moved from ${journey.firstWeight} to ${journey.bestWeight} ${unit} on ${journey.name}`,
      date: journey.bestDate,
    }));

  const nextTarget = WORKOUT_COUNT_MILESTONES.find(
    (count) => count > oldestFirst.length,
  );

  return {
    reached: [...countMilestones, ...weightMilestones].sort((a, b) => b.date - a.date),
    next: nextTarget
      ? { target: nextTarget, remaining: nextTarget - oldestFirst.length }
      : null,
  };
}
