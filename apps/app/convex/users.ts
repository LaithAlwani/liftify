import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { getCurrentUser, getCurrentUserOrThrow } from "./model";

// Called on first authenticated load. Creates the user row if missing and keeps
// the profile in sync with Clerk. The app is free, so a new user has full access
// the moment their row exists.
export const getOrCreateCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (existing) {
      const patch: Partial<
        Pick<typeof existing, "firstName" | "lastName" | "email">
      > = {};
      if (identity.givenName && existing.firstName !== identity.givenName) {
        patch.firstName = identity.givenName;
      }
      if (identity.familyName && existing.lastName !== identity.familyName) {
        patch.lastName = identity.familyName;
      }
      if (identity.email && existing.email !== identity.email) {
        patch.email = identity.email;
      }
      if (Object.keys(patch).length > 0) await ctx.db.patch(existing._id, patch);
      return existing._id;
    }

    const now = Date.now();
    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      email: identity.email ?? "",
      firstName: identity.givenName ?? undefined,
      lastName: identity.familyName ?? undefined,
      units: "lb", // default; toggle to kg in settings later
      createdAt: now,
    });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => getCurrentUser(ctx),
});

const LB_PER_KG = 2.2046226218;
const round1 = (n: number) => Math.round(n * 10) / 10;

// Switch weight units AND convert every stored weight (workouts, body entries,
// bodyweight default) so all numbers across the app read correctly afterward.
export const setUnits = mutation({
  args: { units: v.union(v.literal("kg"), v.literal("lb")) },
  handler: async (ctx, { units }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User row missing");
    if (user.units === units) return; // no change

    // Only two units, so the direction is implied by the target.
    const factor = units === "kg" ? 1 / LB_PER_KG : LB_PER_KG;
    const conv = (w: number) => (w > 0 ? round1(w * factor) : w);

    const workouts = await ctx.db
      .query("workouts")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .collect();
    for (const w of workouts) {
      await ctx.db.patch(w._id, {
        exercises: w.exercises.map((ex) => ({
          ...ex,
          sets: ex.sets.map((s) => ({ ...s, weight: conv(s.weight) })),
        })),
      });
    }

    const entries = await ctx.db
      .query("bodyEntries")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .collect();
    for (const e of entries) {
      await ctx.db.patch(e._id, { weight: conv(e.weight) });
    }

    await ctx.db.patch(user._id, {
      units,
      ...(user.bodyWeight ? { bodyWeight: conv(user.bodyWeight) } : {}),
      ...(user.goalWeight ? { goalWeight: conv(user.goalWeight) } : {}),
    });
  },
});

// Update training preferences (weekly goal, rest length, bodyweight default).
export const setPreferences = mutation({
  args: {
    weeklyGoal: v.optional(v.number()),
    restSeconds: v.optional(v.number()),
    bodyWeight: v.optional(v.number()),
  },
  handler: async (ctx, { weeklyGoal, restSeconds, bodyWeight }) => {
    const user = await getCurrentUserOrThrow(ctx);
    const patch: { weeklyGoal?: number; restSeconds?: number; bodyWeight?: number } = {};
    if (weeklyGoal !== undefined) {
      patch.weeklyGoal = Math.min(14, Math.max(1, Math.round(weeklyGoal)));
    }
    if (restSeconds !== undefined) {
      patch.restSeconds = Math.min(600, Math.max(15, Math.round(restSeconds)));
    }
    if (bodyWeight !== undefined) {
      patch.bodyWeight = Math.max(0, round1(bodyWeight));
    }
    await ctx.db.patch(user._id, patch);
  },
});

// Save beginner preferences: owned equipment, areas to be gentle with, and the
// body-weight goal. Pass `goalWeight: 0` to clear the goal.
export const setBeginnerPreferences = mutation({
  args: {
    equipment: v.optional(v.array(v.string())),
    sensitiveAreas: v.optional(v.array(v.string())),
    goalWeight: v.optional(v.number()),
  },
  handler: async (ctx, { equipment, sensitiveAreas, goalWeight }) => {
    const user = await getCurrentUserOrThrow(ctx);
    const patch: {
      equipment?: string[];
      sensitiveAreas?: string[];
      goalWeight?: number | undefined;
    } = {};
    if (equipment !== undefined) patch.equipment = equipment.slice(0, 20);
    if (sensitiveAreas !== undefined) {
      patch.sensitiveAreas = sensitiveAreas.slice(0, 10);
    }
    if (goalWeight !== undefined) {
      patch.goalWeight = goalWeight > 0 ? round1(goalWeight) : undefined;
    }
    await ctx.db.patch(user._id, patch);
  },
});

// Wipes all of the current user's data + their user row. The Clerk account is
// deleted separately by the /api/delete-account route handler.
export const deleteAccount = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrow(ctx);

    const workouts = await ctx.db
      .query("workouts")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .collect();
    for (const w of workouts) await ctx.db.delete(w._id);

    const entries = await ctx.db
      .query("bodyEntries")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .collect();
    for (const e of entries) await ctx.db.delete(e._id);

    const templates = await ctx.db
      .query("templates")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const template of templates) await ctx.db.delete(template._id);

    await ctx.db.delete(user._id);
  },
});
