// Shared types + pure helpers for the "log a workout" screen.
import type { Bests, Kind } from "@/lib/prs";

export type SetRow = { id: string; reps: string; weight: string; done?: boolean };
// How an exercise felt, from the post-exercise comfort check.
export type Comfort = "great" | "tight" | "skip";
export type Entry = {
  id: string;
  name: string;
  kind?: Kind;
  comfort?: Comfort;
  sets: SetRow[];
};

// Session clock: `base` ms already counted, plus the live segment since
// `runningSince` (null while paused). Elapsed = base + (now - runningSince).
export type SessionTimer = { base: number; runningSince: number | null };

export const DRAFT_KEY = "liftify:draft-workout";
export const TIMER_KEY = "liftify:session-timer";
// 60s suits beginner home workouts with light weights. Users can change it in Settings.
export const REST_DEFAULT = 60; // seconds

let counter = 0;
export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `r${counter++}`;

export const toNum = (text: string) => (text.trim() === "" ? 0 : Number(text));
export const round1 = (value: number) => Math.round(value * 10) / 10;

// A set can be finished once it has reps. Weight may be 0 (bodyweight moves).
export const canFinishSet = (set: SetRow) => toNum(set.reps) > 0;

export function fmtDuration(totalSec: number) {
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${minutes}:${ss}`;
}

// Forget the in-progress draft + session clock (after saving or discarding).
export function clearSessionStorage() {
  try {
    localStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(TIMER_KEY);
  } catch {
    /* ignore */
  }
}

// Fold one bests map into another, keeping the higher of each record. Used to
// track the running session record as sets are completed one at a time.
export function mergeBests(
  target: Map<string, Bests>,
  additions: Map<string, Bests>,
) {
  for (const [key, addition] of additions) {
    const current = target.get(key);
    target.set(
      key,
      current
        ? {
            maxWeight: Math.max(current.maxWeight, addition.maxWeight),
            best1RM: Math.max(current.best1RM, addition.best1RM),
            maxReps: Math.max(current.maxReps, addition.maxReps),
          }
        : addition,
    );
  }
}

type SavedExercise = {
  name: string;
  kind?: Kind;
  sets: { reps: number; weight: number }[];
};

// Turn saved exercises (a workout or template) into editable form rows.
// `done` pre-checks every set (edit mode); `blankZeroWeight` leaves a 0 target
// weight empty so it is filled in live (templates).
export function toEntries(
  exercises: SavedExercise[],
  kindByName: Map<string, Kind>,
  options: { done?: boolean; blankZeroWeight?: boolean } = {},
): Entry[] {
  return exercises.map((exercise) => ({
    id: uid(),
    name: exercise.name,
    kind: exercise.kind ?? kindByName.get(exercise.name.toLowerCase()),
    sets: exercise.sets.map((set) => ({
      id: uid(),
      reps: String(set.reps),
      weight:
        options.blankZeroWeight && set.weight <= 0 ? "" : String(set.weight),
      ...(options.done ? { done: true } : {}),
    })),
  }));
}

// Live numbers for the session header and the desktop rail.
export function computeSessionStats(
  entries: Entry[],
  bodyWeight: number,
  bestByExercise: Map<string, number>,
) {
  let setsDone = 0;
  let volume = 0;
  let newPrCount = 0;

  for (const entry of entries) {
    // Volume honors the exercise's mode: bodyweight folds in body weight,
    // dumbbell counts both hands. Matches lib/prs.ts exerciseVolume.
    const sideMultiplier = entry.kind === "dumbbell" ? 2 : 1;
    const doneSets = entry.sets.filter((set) => set.done);
    setsDone += doneSets.length;
    for (const set of doneSets) {
      const load =
        entry.kind === "bodyweight"
          ? toNum(set.weight) + bodyWeight
          : toNum(set.weight);
      volume += toNum(set.reps) * load * sideMultiplier;
    }

    // A "new PR" is an exercise whose best done set beats the all-time best.
    const best = bestByExercise.get(entry.name.toLowerCase());
    if (best !== undefined && doneSets.length > 0) {
      const bestDone = Math.max(...doneSets.map((set) => toNum(set.weight)));
      if (bestDone > best) newPrCount += 1;
    }
  }

  return { setsDone, volume, newPrCount };
}
