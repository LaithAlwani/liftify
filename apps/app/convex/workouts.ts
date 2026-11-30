import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import {
  getCurrentUser,
  getCurrentUserOrThrow,
  getOrCreateUser,
} from "./model";
import { comfortValidator } from "./schema";
import { exercisesToStored, withDisplayExercises } from "./units";
import { LIMITS, assertExerciseListWithinLimits, assertMaxLength } from "./limits";

// Every screen asks for the same number of recent workouts so they all share
// one cached query result instead of each re-reading the table.
const RECENT_WORKOUT_LIMIT = 300;

const setEntry = v.object({
  reps: v.number(),
  weight: v.number(),
});

const exerciseKind = v.union(v.literal("bodyweight"), v.literal("dumbbell"));

const exerciseEntry = v.object({
  name: v.string(),
  kind: v.optional(exerciseKind),
  comfort: v.optional(comfortValidator),
  sets: v.array(setEntry),
});

type ExerciseInput = {
  name: string;
  kind?: "bodyweight" | "dumbbell";
  comfort?: "great" | "tight" | "skip";
  sets: { reps: number; weight: number }[];
};

function cleanExercises(exercises: ExerciseInput[]) {
  return exercises
    .map((e) => ({
      name: e.name.trim(),
      // Only keep a kind when it's set — a standard exercise stores no field.
      ...(e.kind ? { kind: e.kind } : {}),
      ...(e.comfort ? { comfort: e.comfort } : {}),
      sets: e.sets
        .map((s) => ({
          reps: Math.max(0, Math.round(s.reps)),
          weight: Math.max(0, s.weight),
        }))
        // keep a set if it records reps or weight (weight 0 = bodyweight)
        .filter((s) => s.reps > 0 || s.weight > 0),
    }))
    .filter((e) => e.name.length > 0 && e.sets.length > 0);
}

export const create = mutation({
  args: {
    name: v.optional(v.string()),
    date: v.optional(v.number()),
    durationSec: v.optional(v.number()),
    exercises: v.array(exerciseEntry),
  },
  handler: async (ctx, { name, date, durationSec, exercises }) => {
    const user = await getOrCreateUser(ctx);

    const cleaned = cleanExercises(exercises);
    assertExerciseListWithinLimits(cleaned);
    if (name !== undefined) assertMaxLength(name.trim(), LIMITS.nameLength, "Workout name");
    if (cleaned.length === 0) {
      throw new Error("Add at least one exercise with a set");
    }

    return await ctx.db.insert("workouts", {
      userId: user._id,
      name: name?.trim() || "Workout",
      date: date ?? Date.now(),
      durationSec:
        durationSec !== undefined && durationSec > 0
          ? Math.round(durationSec)
          : undefined,
      exercises: exercisesToStored(user, cleaned),
    });
  },
});

export const getById = query({
  args: { workoutId: v.id("workouts") },
  handler: async (ctx, { workoutId }) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    const workout = await ctx.db.get(workoutId);
    if (!workout || workout.userId !== user._id) return null;
    return withDisplayExercises(user, workout);
  },
});

export const update = mutation({
  args: {
    workoutId: v.id("workouts"),
    name: v.optional(v.string()),
    exercises: v.array(exerciseEntry),
  },
  handler: async (ctx, { workoutId, name, exercises }) => {
    const user = await getCurrentUserOrThrow(ctx);
    const workout = await ctx.db.get(workoutId);
    if (!workout || workout.userId !== user._id) {
      throw new Error("Workout not found");
    }

    const cleaned = cleanExercises(exercises);
    assertExerciseListWithinLimits(cleaned);
    if (name !== undefined) assertMaxLength(name.trim(), LIMITS.nameLength, "Workout name");
    if (cleaned.length === 0) {
      throw new Error("Add at least one exercise with a set");
    }

    await ctx.db.patch(workoutId, {
      name: name?.trim() || workout.name,
      exercises: exercisesToStored(user, cleaned),
    });
  },
});

export const listForUser = query({
  // `limit` is accepted but ignored so app versions still cached by the
  // service worker (which send it) don't fail. Safe to remove later.
  args: { limit: v.optional(v.number()) },
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];
    const workouts = await ctx.db
      .query("workouts")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(RECENT_WORKOUT_LIMIT);
    return workouts.map((workout) => withDisplayExercises(user, workout));
  },
});

// Every workout, for the CSV export in Settings. Called once on demand (not a
// live subscription), so reading the full history here is a one-off cost.
export const listAllForExport = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];
    const workouts = await ctx.db
      .query("workouts")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();
    return workouts.map((workout) => withDisplayExercises(user, workout));
  },
});

export const getLast = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    const lastWorkout = await ctx.db
      .query("workouts")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .order("desc")
      .first();
    return lastWorkout ? withDisplayExercises(user, lastWorkout) : null;
  },
});

export const remove = mutation({
  args: { workoutId: v.id("workouts") },
  handler: async (ctx, { workoutId }) => {
    const user = await getCurrentUserOrThrow(ctx);
    const workout = await ctx.db.get(workoutId);
    if (!workout || workout.userId !== user._id) {
      throw new Error("Workout not found");
    }
    await ctx.db.delete(workoutId);
  },
});
