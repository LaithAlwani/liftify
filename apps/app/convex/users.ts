import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { getCurrentUser, getCurrentUserOrThrow } from "./model";
import { storageUnitsOf, toDisplayWeight, toStoredWeight } from "./units";
import {
  ALLOWED_EQUIPMENT,
  ALLOWED_SENSITIVE_AREAS,
  LIMITS,
  assertNumberInRange,
  keepAllowedValues,
} from "./limits";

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

// The profile with bodyWeight/goalWeight shown in the user's chosen units.
export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    return {
      ...user,
      bodyWeight:
        user.bodyWeight !== undefined ? toDisplayWeight(user, user.bodyWeight) : undefined,
      goalWeight:
        user.goalWeight !== undefined ? toDisplayWeight(user, user.goalWeight) : undefined,
    };
  },
});

const round1 = (n: number) => Math.round(n * 10) / 10;

// Switch which unit weights are SHOWN in. Stored data is never touched; the
// queries convert on the way out (see convex/units.ts), so this is one write.
export const setUnits = mutation({
  args: { units: v.union(v.literal("kg"), v.literal("lb")) },
  handler: async (ctx, { units }) => {
    const user = await getCurrentUserOrThrow(ctx);
    if (user.units === units) return;
    await ctx.db.patch(user._id, {
      units,
      // Pin the storage unit the first time an older account switches.
      storageUnits: storageUnitsOf(user),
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
      assertNumberInRange(weeklyGoal, 14, "Weekly goal");
      patch.weeklyGoal = Math.min(14, Math.max(1, Math.round(weeklyGoal)));
    }
    if (restSeconds !== undefined) {
      assertNumberInRange(restSeconds, 600, "Rest time");
      patch.restSeconds = Math.min(600, Math.max(15, Math.round(restSeconds)));
    }
    if (bodyWeight !== undefined) {
      assertNumberInRange(bodyWeight, LIMITS.maxBodyWeight, "Body weight");
      patch.bodyWeight = toStoredWeight(user, Math.max(0, round1(bodyWeight)));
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
    if (equipment !== undefined) {
      patch.equipment = keepAllowedValues(equipment, ALLOWED_EQUIPMENT);
    }
    if (sensitiveAreas !== undefined) {
      patch.sensitiveAreas = keepAllowedValues(sensitiveAreas, ALLOWED_SENSITIVE_AREAS);
    }
    if (goalWeight !== undefined) {
      assertNumberInRange(goalWeight, LIMITS.maxBodyWeight, "Goal weight");
      patch.goalWeight =
        goalWeight > 0 ? toStoredWeight(user, round1(goalWeight)) : undefined;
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

    const checkins = await ctx.db
      .query("checkins")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .collect();
    for (const checkin of checkins) await ctx.db.delete(checkin._id);

    await ctx.db.delete(user._id);
  },
});
