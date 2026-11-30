import { v } from "convex/values";

import { query, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { getCurrentUser } from "./model";

// "Swap for a gentler move": given an exercise, suggest up to 3 easier
// alternatives that work the same muscles with equipment the user owns.
//
// 1. A hand-picked list (below) is checked first. These are the swaps a coach
//    would suggest. Edit freely; names must match the Free Exercise DB exactly.
// 2. Otherwise, fall back to beginner-level exercises for the same muscle group.

const CURATED_SWAPS: Record<string, string[]> = {
  // Legs
  "Goblet Squat": ["Bodyweight Squat", "Squats - With Bands", "Sit Squats"],
  "Dumbbell Squat": ["Bodyweight Squat", "Squats - With Bands", "Sit Squats"],
  "Dumbbell Lunges": ["Bodyweight Walking Lunge", "Bodyweight Squat"],
  Lunge: ["Bodyweight Walking Lunge", "Bodyweight Squat"],
  "Dumbbell Rear Lunge": ["Bodyweight Walking Lunge", "Bodyweight Squat"],
  "Split Squats": ["Bodyweight Squat", "Sit Squats"],
  "Bulgarian Split Squat": ["Bodyweight Squat", "Sit Squats"],
  "Stiff-Legged Dumbbell Deadlift": ["Butt Lift (Bridge)", "Band Good Morning", "Hip Extension with Bands"],
  "Romanian Deadlift": ["Butt Lift (Bridge)", "Band Good Morning", "Hip Extension with Bands"],
  // Chest
  Pushups: ["Incline Push-Up", "Bench Press - With Bands"],
  "Push Up": ["Incline Push-Up", "Bench Press - With Bands"],
  "Dumbbell Bench Press": ["Dumbbell Floor Press", "Bench Press - With Bands", "Incline Push-Up"],
  "Dumbbell Floor Press": ["Bench Press - With Bands", "Incline Push-Up"],
  // Shoulders
  "Side Lateral Raise": ["Lateral Raise - With Bands", "Band Pull Apart"],
  "Lateral Raise": ["Lateral Raise - With Bands", "Band Pull Apart"],
  "Standing Dumbbell Press": ["Seated Dumbbell Press", "Lateral Raise - With Bands"],
  "Dumbbell Shoulder Press": ["Seated Dumbbell Press", "Lateral Raise - With Bands"],
  "Seated Dumbbell Press": ["Lateral Raise - With Bands", "Band Pull Apart"],
  // Back
  "Bent Over Two-Dumbbell Row": ["One-Arm Dumbbell Row", "Back Flyes - With Bands", "Band Pull Apart"],
  "One-Arm Dumbbell Row": ["Back Flyes - With Bands", "Band Pull Apart"],
  // Arms
  "Bench Dips": ["Tricep Dumbbell Kickback", "Standing Dumbbell Triceps Extension"],
  // Core
  Plank: ["Dead Bug", "Crunches"],
};

// Words that flag moves to avoid for each sensitive area.
const AREA_RISK_WORDS: Record<string, string[]> = {
  lower_back: ["deadlift", "good morning", "bent over", "superman", "hyperextension"],
  shoulders: ["overhead", "handstand", "upright row", "behind", "dips"],
  knees: ["jump", "plyo", "lunge", "split squat", "pistol"],
};

const MAX_SUGGESTIONS = 3;

function isRiskyFor(exerciseName: string, sensitiveAreas: string[]) {
  const lowerName = exerciseName.toLowerCase();
  return sensitiveAreas.some((area) =>
    (AREA_RISK_WORDS[area] ?? []).some((word) => lowerName.includes(word)),
  );
}

// Index lookup by exact name — reads one row instead of the whole library.
async function findExerciseByName(ctx: QueryCtx, name: string) {
  return await ctx.db
    .query("exercises")
    .withIndex("by_name", (q) => q.eq("name", name))
    .first();
}

export const suggest = query({
  args: { exerciseName: v.string() },
  handler: async (ctx, { exerciseName }) => {
    const user = await getCurrentUser(ctx);
    const sensitiveAreas = user?.sensitiveAreas ?? [];
    // Bodyweight is always available, so it is always allowed.
    const ownedEquipment = new Set([...(user?.equipment ?? []), "body only"]);
    const hasEquipmentPreference = (user?.equipment?.length ?? 0) > 0;

    const current = await findExerciseByName(ctx, exerciseName);

    const canUse = (equipment: string | undefined) =>
      !hasEquipmentPreference || !equipment || ownedEquipment.has(equipment);

    const toSuggestion = (exercise: Doc<"exercises">) => ({
      _id: exercise._id,
      name: exercise.name,
      equipment: exercise.equipment,
      level: exercise.level,
      image: exercise.images?.[0],
    });

    const curatedNames = CURATED_SWAPS[exerciseName] ?? [];
    const curatedLookups = await Promise.all(
      curatedNames.map((name) => findExerciseByName(ctx, name)),
    );
    const curated = curatedLookups
      .filter((exercise) => exercise !== null)
      .filter((exercise) => !isRiskyFor(exercise.name, sensitiveAreas));

    if (curated.length >= MAX_SUGGESTIONS || !current?.muscleGroup) {
      return curated.slice(0, MAX_SUGGESTIONS).map(toSuggestion);
    }

    const curatedIds = new Set(curated.map((exercise) => exercise._id));
    const beginnerMovesForMuscle = await ctx.db
      .query("exercises")
      .withIndex("by_muscle_level", (q) =>
        q.eq("muscleGroup", current.muscleGroup).eq("level", "beginner"),
      )
      .collect();
    const sameMuscleBeginnerMoves = beginnerMovesForMuscle.filter(
      (exercise) =>
        exercise.name !== exerciseName &&
        !curatedIds.has(exercise._id) &&
        canUse(exercise.equipment) &&
        !isRiskyFor(exercise.name, sensitiveAreas),
    );

    return [...curated, ...sameMuscleBeginnerMoves]
      .slice(0, MAX_SUGGESTIONS)
      .map(toSuggestion);
  },
});
