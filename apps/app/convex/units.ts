// Weight unit conversion at the API boundary.
//
// Weights are stored in the user's `storageUnits` and never rewritten. The
// user's `units` field is only the unit they want to SEE. Queries convert
// stored -> display on the way out; mutations convert display -> stored on the
// way in. Switching kg/lb is then a single patch on the user row instead of a
// rewrite of every workout and body entry.
import type { Doc } from "./_generated/dataModel";

export type WeightUnits = "kg" | "lb";

const LB_PER_KG = 2.2046226218;

// Users created before `storageUnits` existed had their data rewritten on every
// switch, so their stored numbers are in whatever `units` currently says.
export function storageUnitsOf(user: Doc<"users">): WeightUnits {
  return user.storageUnits ?? user.units;
}

function convertWeight(weight: number, from: WeightUnits, to: WeightUnits) {
  if (from === to || weight <= 0) return weight;
  return from === "lb" ? weight / LB_PER_KG : weight * LB_PER_KG;
}

// Stored -> what the user sees. Rounded to 0.1 so "61.234 kg" reads "61.2".
export function toDisplayWeight(user: Doc<"users">, storedWeight: number) {
  const converted = convertWeight(storedWeight, storageUnitsOf(user), user.units);
  if (storageUnitsOf(user) === user.units) return converted;
  return Math.round(converted * 10) / 10;
}

// What the user typed -> stored. Not rounded, so the stored value stays precise.
export function toStoredWeight(user: Doc<"users">, displayWeight: number) {
  return convertWeight(displayWeight, user.units, storageUnitsOf(user));
}

type ExerciseWithSets = { sets: { reps: number; weight: number }[] };

function convertExerciseWeights<T extends ExerciseWithSets>(
  exercises: T[],
  convertOne: (weight: number) => number,
): T[] {
  return exercises.map((exercise) => ({
    ...exercise,
    sets: exercise.sets.map((set) => ({ ...set, weight: convertOne(set.weight) })),
  }));
}

export function exercisesToDisplay<T extends ExerciseWithSets>(
  user: Doc<"users">,
  exercises: T[],
): T[] {
  return convertExerciseWeights(exercises, (weight) => toDisplayWeight(user, weight));
}

export function exercisesToStored<T extends ExerciseWithSets>(
  user: Doc<"users">,
  exercises: T[],
): T[] {
  return convertExerciseWeights(exercises, (weight) => toStoredWeight(user, weight));
}

// Any document carrying an embedded `exercises` list (workouts, templates).
export function withDisplayExercises<T extends { exercises: ExerciseWithSets[] }>(
  user: Doc<"users">,
  document: T,
): T {
  return { ...document, exercises: exercisesToDisplay(user, document.exercises) };
}
