// Weight unit conversion at the data boundary (lib/data.ts).
//
// Weights are stored in the user's `storageUnits` and never rewritten. The
// user's `units` field is only the unit they want to SEE. Reads convert
// stored -> display on the way out; writes convert display -> stored on the
// way in. Switching kg/lb is then a single profile update instead of a
// rewrite of every workout and body entry.

export type WeightUnits = "kg" | "lb";

export type UnitPrefs = { units: WeightUnits; storageUnits: WeightUnits };

const LB_PER_KG = 2.2046226218;

function convertWeight(weight: number, from: WeightUnits, to: WeightUnits) {
  if (from === to || weight <= 0) return weight;
  return from === "lb" ? weight / LB_PER_KG : weight * LB_PER_KG;
}

// Stored -> what the user sees. Rounded to 0.1 so "61.234 kg" reads "61.2".
export function toDisplayWeight(user: UnitPrefs, storedWeight: number) {
  const converted = convertWeight(storedWeight, user.storageUnits, user.units);
  if (user.storageUnits === user.units) return converted;
  return Math.round(converted * 10) / 10;
}

// What the user typed -> stored. Not rounded, so the stored value stays precise.
export function toStoredWeight(user: UnitPrefs, displayWeight: number) {
  return convertWeight(displayWeight, user.units, user.storageUnits);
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
  user: UnitPrefs,
  exercises: T[],
): T[] {
  return convertExerciseWeights(exercises, (weight) => toDisplayWeight(user, weight));
}

export function exercisesToStored<T extends ExerciseWithSets>(
  user: UnitPrefs,
  exercises: T[],
): T[] {
  return convertExerciseWeights(exercises, (weight) => toStoredWeight(user, weight));
}

// Any document carrying an embedded `exercises` list (workouts, templates).
export function withDisplayExercises<T extends { exercises: ExerciseWithSets[] }>(
  user: UnitPrefs,
  document: T,
): T {
  return { ...document, exercises: exercisesToDisplay(user, document.exercises) };
}
