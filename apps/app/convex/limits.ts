// Server-side size limits for everything a user can write.
//
// Why: sign-up is free and the Convex URL is public, so without caps one
// account could store ~1 MB documents in a loop and run up database I/O
// (which Convex bills for) or bloat the user row that every query reads.
// The UI sets matching `maxLength`s so normal use never hits these errors.
//
// Pure TypeScript (no Convex runtime imports) so it can be unit-tested.

export const LIMITS = {
  exercisesPerWorkout: 30,
  setsPerExercise: 20,
  nameLength: 80, // workout, template and exercise names
  notesLength: 500, // body-entry notes
  maxReps: 1000,
  maxWeight: 5000, // in the user's units; far above any real lift
  maxBodyWeight: 2000,
  maxMeasurement: 500,
} as const;

// Values the Settings screen offers. Anything else is rejected. Keep in sync
// with lib/exercise-filters.ts (a unit test checks they match).
export const ALLOWED_EQUIPMENT = [
  "body only",
  "dumbbell",
  "bands",
  "kettlebells",
  "exercise ball",
  "medicine ball",
  "foam roll",
  "barbell",
  "e-z curl bar",
  "cable",
  "machine",
] as const;

export const ALLOWED_SENSITIVE_AREAS = ["lower_back", "shoulders", "knees"] as const;

export function assertMaxLength(value: string, maxLength: number, label: string) {
  if (value.length > maxLength) {
    throw new Error(`${label} must be ${maxLength} characters or fewer.`);
  }
}

export function assertMaxCount(items: readonly unknown[], maxCount: number, label: string) {
  if (items.length > maxCount) {
    throw new Error(`You can add at most ${maxCount} ${label}.`);
  }
}

// Rejects NaN / Infinity (v.number() allows them) and out-of-range values.
export function assertNumberInRange(value: number, max: number, label: string) {
  if (!Number.isFinite(value) || value < 0 || value > max) {
    throw new Error(`${label} must be a number between 0 and ${max}.`);
  }
}

// Keeps only known values (deduplicated). Dropping rather than throwing means an
// older account holding a since-removed option can still save its settings.
export function keepAllowedValues(
  values: readonly string[],
  allowedValues: readonly string[],
): string[] {
  const knownValues = values.filter((value) => allowedValues.includes(value));
  return [...new Set(knownValues)];
}

type ExerciseWithSets = {
  name: string;
  sets: { reps: number; weight: number }[];
};

// Shared by workouts and templates: caps list sizes, name lengths and numbers.
export function assertExerciseListWithinLimits(exercises: readonly ExerciseWithSets[]) {
  assertMaxCount(exercises, LIMITS.exercisesPerWorkout, "exercises");
  for (const exercise of exercises) {
    assertMaxLength(exercise.name, LIMITS.nameLength, "Exercise name");
    assertMaxCount(exercise.sets, LIMITS.setsPerExercise, "sets per exercise");
    for (const set of exercise.sets) {
      assertNumberInRange(set.reps, LIMITS.maxReps, "Reps");
      assertNumberInRange(set.weight, LIMITS.maxWeight, "Weight");
    }
  }
}

// Optional measurements (waist, chest, ...) on a body entry.
export function assertMeasurementsWithinLimits(
  measurements: Record<string, number | undefined> | undefined,
) {
  if (!measurements) return;
  for (const value of Object.values(measurements)) {
    if (value !== undefined) {
      assertNumberInRange(value, LIMITS.maxMeasurement, "Measurement");
    }
  }
}
