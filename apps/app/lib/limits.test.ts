import { describe, expect, it } from "vitest";
import {
  ALLOWED_EQUIPMENT,
  ALLOWED_SENSITIVE_AREAS,
  LIMITS,
  assertExerciseListWithinLimits,
  assertMaxLength,
  assertMeasurementsWithinLimits,
  assertNumberInRange,
  keepAllowedValues,
} from "../convex/limits";
import {
  GYM_EQUIPMENT_OPTIONS,
  HOME_EQUIPMENT_OPTIONS,
  SENSITIVE_AREA_OPTIONS,
} from "./exercise-filters";

function makeExercise(setCount: number, name = "Bodyweight Squat") {
  return {
    name,
    sets: Array.from({ length: setCount }, () => ({ reps: 10, weight: 0 })),
  };
}

describe("assertExerciseListWithinLimits", () => {
  it("accepts a normal workout", () => {
    const normalWorkout = [makeExercise(3), makeExercise(3, "Incline Push-Up")];
    expect(() => assertExerciseListWithinLimits(normalWorkout)).not.toThrow();
  });

  it("accepts exactly the maximum sizes", () => {
    const largestAllowed = Array.from({ length: LIMITS.exercisesPerWorkout }, () =>
      makeExercise(LIMITS.setsPerExercise, "x".repeat(LIMITS.nameLength)),
    );
    expect(() => assertExerciseListWithinLimits(largestAllowed)).not.toThrow();
  });

  it("rejects too many exercises", () => {
    const tooManyExercises = Array.from({ length: LIMITS.exercisesPerWorkout + 1 }, () =>
      makeExercise(1),
    );
    expect(() => assertExerciseListWithinLimits(tooManyExercises)).toThrow(/at most/);
  });

  it("rejects too many sets on one exercise", () => {
    expect(() =>
      assertExerciseListWithinLimits([makeExercise(LIMITS.setsPerExercise + 1)]),
    ).toThrow(/sets per exercise/);
  });

  it("rejects an over-long exercise name", () => {
    const longName = "x".repeat(LIMITS.nameLength + 1);
    expect(() => assertExerciseListWithinLimits([makeExercise(1, longName)])).toThrow(
      /Exercise name/,
    );
  });

  it("rejects NaN, Infinity and out-of-range set numbers", () => {
    const badSets = [
      { reps: Number.NaN, weight: 0 },
      { reps: 10, weight: Number.POSITIVE_INFINITY },
      { reps: LIMITS.maxReps + 1, weight: 0 },
      { reps: 10, weight: LIMITS.maxWeight + 1 },
    ];
    for (const badSet of badSets) {
      expect(() =>
        assertExerciseListWithinLimits([{ name: "Plank", sets: [badSet] }]),
      ).toThrow();
    }
  });
});

describe("single-value checks", () => {
  it("assertMaxLength allows the limit and rejects one more", () => {
    expect(() => assertMaxLength("x".repeat(LIMITS.notesLength), LIMITS.notesLength, "Notes")).not.toThrow();
    expect(() =>
      assertMaxLength("x".repeat(LIMITS.notesLength + 1), LIMITS.notesLength, "Notes"),
    ).toThrow(/Notes/);
  });

  it("assertNumberInRange rejects negatives and non-finite numbers", () => {
    expect(() => assertNumberInRange(-1, 100, "Weight")).toThrow();
    expect(() => assertNumberInRange(Number.NaN, 100, "Weight")).toThrow();
    expect(() => assertNumberInRange(100, 100, "Weight")).not.toThrow();
  });

  it("assertMeasurementsWithinLimits ignores missing values", () => {
    expect(() => assertMeasurementsWithinLimits(undefined)).not.toThrow();
    expect(() => assertMeasurementsWithinLimits({ waist: 32, chest: undefined })).not.toThrow();
    expect(() =>
      assertMeasurementsWithinLimits({ waist: LIMITS.maxMeasurement + 1 }),
    ).toThrow(/Measurement/);
  });
});

describe("keepAllowedValues", () => {
  it("drops unknown values and duplicates", () => {
    const submitted = ["dumbbell", "x".repeat(10_000), "dumbbell", "bands"];
    expect(keepAllowedValues(submitted, ALLOWED_EQUIPMENT)).toEqual(["dumbbell", "bands"]);
  });
});

// The server allowlists must match what Settings offers, or a choice in the UI
// would silently fail to save.
describe("allowlists match the Settings options", () => {
  it("equipment", () => {
    const settingsValues = [...HOME_EQUIPMENT_OPTIONS, ...GYM_EQUIPMENT_OPTIONS].map(
      (option) => option.value,
    );
    expect([...settingsValues].sort()).toEqual([...ALLOWED_EQUIPMENT].sort());
  });

  it("sensitive areas", () => {
    const settingsValues = SENSITIVE_AREA_OPTIONS.map((option) => option.value);
    expect([...settingsValues].sort()).toEqual([...ALLOWED_SENSITIVE_AREAS].sort());
  });
});
