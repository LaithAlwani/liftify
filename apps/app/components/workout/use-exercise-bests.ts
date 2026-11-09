import { useMemo, useRef } from "react";
import {
  bestsByExercise as computeBests,
  detectPRs,
  withBodyweight,
  type Bests,
  type Kind,
  type PR,
} from "@/lib/prs";
import {
  mergeBests,
  toNum,
  type Entry,
  type SetRow,
} from "@/lib/workout-session";

type HistoryWorkout = Parameters<typeof withBodyweight>[0][number];

// Everything the log screen needs to compare today against past lifting:
//   bestByExercise -> heaviest weight ever per exercise (the "vs BEST" chip)
//   findNewPrs     -> which records a just-completed set beat
export function useExerciseBests(
  history: HistoryWorkout[] | undefined,
  kindByName: Map<string, Kind>,
  bodyWeight: number,
) {
  const bestByExercise = useMemo(() => {
    const bestWeights = new Map<string, number>();
    for (const workout of history ?? []) {
      for (const exercise of workout.exercises) {
        const weights = exercise.sets
          .map((set) => set.weight)
          .filter((weight) => weight > 0);
        if (weights.length === 0) continue;
        const key = exercise.name.toLowerCase();
        const heaviest = Math.max(...weights);
        const previous = bestWeights.get(key);
        if (previous === undefined || heaviest > previous) {
          bestWeights.set(key, heaviest);
        }
      }
    }
    return bestWeights;
  }, [history]);

  // Full all-time records (weight / est. 1RM / reps) from prior history, with
  // body weight folded into bodyweight moves: the baseline a new set beats.
  const priorBests = useMemo(
    () => computeBests(withBodyweight(history ?? [], kindByName, bodyWeight)),
    [history, kindByName, bodyWeight],
  );

  // Records set earlier in THIS session, so a later set only celebrates when it
  // beats the running high, not every set that clears the old history record.
  const sessionBestsRef = useRef<Map<string, Bests>>(new Map());

  function findNewPrs(entry: Entry, set: SetRow): PR[] {
    try {
      const singleSet = {
        name: entry.name,
        ...(entry.kind ? { kind: entry.kind } : {}),
        sets: [{ reps: toNum(set.reps), weight: toNum(set.weight) }],
      };
      // Fold body weight in the same way history is folded, so the comparison
      // is apples-to-apples for bodyweight / dumbbell moves.
      const foldedExercises = withBodyweight(
        [{ date: 0, exercises: [singleSet] }],
        kindByName,
        bodyWeight,
      )[0].exercises;

      const baseline = new Map(priorBests);
      mergeBests(baseline, sessionBestsRef.current);
      const prs = detectPRs(foldedExercises, baseline);

      // Track this set as the new running high, but only for exercises that
      // already have a history baseline, so a brand-new exercise (no prior
      // record to break) never starts celebrating its own first sets.
      const setBests = computeBests([{ date: 0, exercises: foldedExercises }]);
      const trackable = new Map<string, Bests>();
      for (const [key, best] of setBests) {
        if (priorBests.has(key)) trackable.set(key, best);
      }
      mergeBests(sessionBestsRef.current, trackable);

      return prs;
    } catch {
      // PR detection is best-effort: never block logging a set.
      return [];
    }
  }

  return { bestByExercise, findNewPrs };
}
