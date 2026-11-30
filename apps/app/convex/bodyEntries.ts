import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import {
  getCurrentUser,
  getCurrentUserOrThrow,
  getOrCreateUser,
} from "./model";
import { toDisplayWeight, toStoredWeight } from "./units";
import {
  LIMITS,
  assertMaxLength,
  assertMeasurementsWithinLimits,
  assertNumberInRange,
} from "./limits";

const measurements = v.object({
  waist: v.optional(v.number()),
  chest: v.optional(v.number()),
  arms: v.optional(v.number()),
  hips: v.optional(v.number()),
  thighs: v.optional(v.number()),
});

// Most recent logged body weight (for bodyweight-load math). Null if none.
export const latestWeight = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    const last = await ctx.db
      .query("bodyEntries")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .order("desc")
      .first();
    return last ? toDisplayWeight(user, last.weight) : null;
  },
});

// Most recent full body entry (weight + measurements) — for the home diagram.
export const latest = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    const last = await ctx.db
      .query("bodyEntries")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .order("desc")
      .first();
    if (!last) return null;
    return {
      weight: toDisplayWeight(user, last.weight),
      measurements: last.measurements ?? null,
      date: last.date,
    };
  },
});

export const create = mutation({
  args: {
    weight: v.number(),
    date: v.optional(v.number()),
    notes: v.optional(v.string()),
    measurements: v.optional(measurements),
  },
  handler: async (ctx, { weight, date, notes, measurements: m }) => {
    const user = await getOrCreateUser(ctx);
    if (!(weight > 0)) throw new Error("Enter a valid weight");
    assertNumberInRange(weight, LIMITS.maxBodyWeight, "Weight");
    if (notes !== undefined) assertMaxLength(notes.trim(), LIMITS.notesLength, "Notes");
    assertMeasurementsWithinLimits(m);

    return await ctx.db.insert("bodyEntries", {
      userId: user._id,
      date: date ?? Date.now(),
      weight: toStoredWeight(user, weight),
      notes: notes?.trim() || undefined,
      measurements: m,
    });
  },
});

// Every screen asks for the same number of entries so they share one cached
// query result instead of each re-reading the table.
const RECENT_ENTRY_LIMIT = 365;

export const listForUser = query({
  // `limit` is accepted but ignored so app versions still cached by the
  // service worker (which send it) don't fail. Safe to remove later.
  args: { limit: v.optional(v.number()) },
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];
    const entries = await ctx.db
      .query("bodyEntries")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(RECENT_ENTRY_LIMIT);
    return entries.map((entry) => ({
      ...entry,
      weight: toDisplayWeight(user, entry.weight),
    }));
  },
});

// Every entry, for the CSV export in Settings. Called once on demand (not a
// live subscription), so reading the full history here is a one-off cost.
export const listAllForExport = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];
    const entries = await ctx.db
      .query("bodyEntries")
      .withIndex("by_user_date", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();
    return entries.map((entry) => ({
      ...entry,
      weight: toDisplayWeight(user, entry.weight),
    }));
  },
});

export const update = mutation({
  args: {
    entryId: v.id("bodyEntries"),
    weight: v.optional(v.number()),
    notes: v.optional(v.string()),
    measurements: v.optional(measurements),
  },
  handler: async (ctx, { entryId, weight, notes, measurements: m }) => {
    const user = await getCurrentUserOrThrow(ctx);
    const entry = await ctx.db.get(entryId);
    if (!entry || entry.userId !== user._id) throw new Error("Entry not found");

    const patch: {
      weight?: number;
      notes?: string | undefined;
      measurements?: typeof m;
    } = {};
    if (weight !== undefined) {
      if (!(weight > 0)) throw new Error("Enter a valid weight");
      assertNumberInRange(weight, LIMITS.maxBodyWeight, "Weight");
      patch.weight = toStoredWeight(user, weight);
    }
    if (notes !== undefined) {
      assertMaxLength(notes.trim(), LIMITS.notesLength, "Notes");
      patch.notes = notes.trim() || undefined;
    }
    assertMeasurementsWithinLimits(m);
    if (m !== undefined) {
      const cleaned: Record<string, number> = {};
      for (const [k, val] of Object.entries(m)) {
        if (typeof val === "number" && val > 0) cleaned[k] = val;
      }
      patch.measurements = Object.keys(cleaned).length ? cleaned : undefined;
    }
    await ctx.db.patch(entryId, patch);
  },
});

export const remove = mutation({
  args: { entryId: v.id("bodyEntries") },
  handler: async (ctx, { entryId }) => {
    const user = await getCurrentUserOrThrow(ctx);
    const entry = await ctx.db.get(entryId);
    if (!entry || entry.userId !== user._id) throw new Error("Entry not found");
    await ctx.db.delete(entryId);
  },
});
