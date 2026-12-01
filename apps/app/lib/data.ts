"use client";

// Liftify's data layer: every read and write the app makes, on top of Supabase.
//
// Components use it exactly like they used Convex:
//   const workouts = useQuery(api.workouts.listForUser, {});   // undefined while loading
//   const createWorkout = useMutation(api.workouts.create);
//
// Security lives in Postgres (Row Level Security + CHECK constraints in
// supabase/migrations). The checks here only give friendlier error messages.
import { useCallback, useEffect, useReducer, useSyncExternalStore } from "react";

import { getSupabase } from "@/lib/supabase/client";
import {
  ALLOWED_EQUIPMENT,
  ALLOWED_SENSITIVE_AREAS,
  LIMITS,
  assertExerciseListWithinLimits,
  assertMaxLength,
  assertMeasurementsWithinLimits,
  assertNumberInRange,
  keepAllowedValues,
} from "@/lib/limits";
import {
  exercisesToStored,
  toDisplayWeight,
  toStoredWeight,
  withDisplayExercises,
  type UnitPrefs,
  type WeightUnits,
} from "@/lib/units";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ExerciseKind = "bodyweight" | "dumbbell";
export type Comfort = "great" | "tight" | "skip";
export type SetEntry = { reps: number; weight: number };
export type LoggedExercise = {
  name: string;
  kind?: ExerciseKind;
  comfort?: Comfort;
  sets: SetEntry[];
};
export type Measurements = {
  waist?: number;
  chest?: number;
  arms?: number;
  hips?: number;
  thighs?: number;
};

export type Workout = {
  _id: string;
  name: string;
  date: number;
  durationSec?: number;
  exercises: LoggedExercise[];
};
export type Template = {
  _id: string;
  name: string;
  exercises: LoggedExercise[];
  createdAt: number;
};
export type BodyEntry = {
  _id: string;
  date: number;
  weight: number;
  notes?: string;
  measurements?: Measurements;
};
export type Exercise = {
  _id: string;
  name: string;
  externalId?: string;
  muscleGroup?: string;
  equipment?: string;
  category?: string;
  level?: string;
  force?: string;
  mechanic?: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  instructions?: string[];
  images?: string[];
  hasDetail?: boolean;
};
type Profile = UnitPrefs & {
  _id: string;
  weeklyGoal?: number;
  restSeconds?: number;
  bodyWeight?: number;
  goalWeight?: number;
  equipment?: string[];
  sensitiveAreas?: string[];
};

// Kept so existing `Id<"workouts">` / `Doc<"templates">` annotations still read well.
type Tables = {
  workouts: Workout;
  templates: Template;
  bodyEntries: BodyEntry;
  exercises: Exercise;
};
export type Doc<TableName extends keyof Tables> = Tables[TableName];
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export type Id<TableName extends keyof Tables> = string;

// ---------------------------------------------------------------------------
// Query cache: a tiny stand-in for Convex's live queries.
// Results are cached per (function, args). Any mutation, auth change or the app
// coming back to the foreground marks everything stale; mounted queries then
// refetch while still showing their last value (no loading flash).
// ponytail: refetch-all after each write; fine at this app's size. Switch to
// per-key invalidation or Supabase Realtime if it ever gets chatty.
// ---------------------------------------------------------------------------

const inFlightOrDone = new Map<string, Promise<unknown>>();
const lastValues = new Map<string, unknown>();
const staleListeners = new Set<() => void>();
let cacheVersion = 0;

function markAllStale() {
  inFlightOrDone.clear();
  cacheVersion += 1;
  staleListeners.forEach((notify) => notify());
}

function loadCached<Result>(key: string, run: () => Promise<Result>): Promise<Result> {
  let promise = inFlightOrDone.get(key) as Promise<Result> | undefined;
  if (!promise) {
    promise = run().then((value) => {
      lastValues.set(key, value);
      return value;
    });
    promise.catch(() => inFlightOrDone.delete(key));
    inFlightOrDone.set(key, promise);
  }
  return promise;
}

// Wire auth + focus events once, in the browser.
let lastUserId: string | null | undefined;
if (typeof window !== "undefined") {
  getSupabase().auth.onAuthStateChange((_event, session) => {
    const userId = session?.user.id ?? null;
    if (userId === lastUserId) return;
    // A different (or no) user: drop everything the previous one could see.
    lastUserId = userId;
    lastValues.clear();
    markAllStale();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") markAllStale();
  });
}

const functionIds = new WeakMap<object, number>();
let nextFunctionId = 0;
function functionIdFor(queryFunction: object) {
  let id = functionIds.get(queryFunction);
  if (id === undefined) {
    nextFunctionId += 1;
    id = nextFunctionId;
    functionIds.set(queryFunction, id);
  }
  return id;
}

const subscribeToStale = (notify: () => void) => {
  staleListeners.add(notify);
  return () => staleListeners.delete(notify);
};
const getCacheVersion = () => cacheVersion;

/** Read data. Returns `undefined` while the first load is in flight. Pass "skip" to not run. */
export function useQuery<Args, Result>(
  queryFunction: (args: Args) => Promise<Result>,
  args: Args | "skip",
): Result | undefined {
  const key =
    args === "skip" ? null : `${functionIdFor(queryFunction)}:${JSON.stringify(args)}`;
  const version = useSyncExternalStore(subscribeToStale, getCacheVersion, getCacheVersion);
  const [, rerender] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    if (key === null || args === "skip") return;
    let isMounted = true;
    loadCached(key, () => queryFunction(args)).then(
      () => isMounted && rerender(),
      (error) => console.error("Liftify query failed", error),
    );
    return () => {
      isMounted = false;
    };
    // `key` already encodes queryFunction + args.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  return key === null ? undefined : (lastValues.get(key) as Result | undefined);
}

/** Write data. Every successful write refreshes all mounted queries. */
export function useMutation<Args, Result>(
  mutationFunction: (args: Args) => Promise<Result>,
) {
  return useCallback(
    async (args: Args) => {
      const result = await mutationFunction(args);
      markAllStale();
      return result;
    },
    [mutationFunction],
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;

// Postgres rows are snake_case with nulls; the app expects camelCase, `_id`, and
// missing optional fields (like Convex returned).
function fromRow<Shape>(row: Row): Shape {
  const document: Row = {};
  for (const [column, value] of Object.entries(row)) {
    if (value === null) continue;
    const field =
      column === "id" ? "_id" : column.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    document[field] = value;
  }
  return document as Shape;
}

// Supabase returns errors instead of throwing; turn them into real Errors so
// `catch (e) { e.message }` in the UI keeps working.
function unwrap<Data>(result: { data: Data; error: { message: string } | null }): Data {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

// Same, for list reads: an empty list instead of null.
function unwrapRows(result: { data: Row[] | null; error: { message: string } | null }): Row[] {
  return unwrap(result) ?? [];
}

// PostgREST returns at most 1000 rows per request, so full exports page through.
async function fetchAllRows(
  buildQuery: (from: number, to: number) => PromiseLike<{
    data: Row[] | null;
    error: { message: string } | null;
  }>,
) {
  const pageSize = 1000;
  const allRows: Row[] = [];
  for (let from = 0; ; from += pageSize) {
    const page = unwrapRows(await buildQuery(from, from + pageSize - 1));
    allRows.push(...page);
    if (page.length < pageSize) return allRows;
  }
}

async function getSessionUser() {
  const { data } = await getSupabase().auth.getSession();
  return data.session?.user ?? null;
}

// The profile is needed by almost every read (unit conversion), so it shares
// the query cache instead of being fetched once per query.
function getProfile(): Promise<Profile | null> {
  return loadCached("profile", async () => {
    const user = await getSessionUser();
    if (!user) return null;
    const row = unwrap(
      await getSupabase().from("profiles").select("*").eq("id", user.id).maybeSingle(),
    );
    return row ? fromRow<Profile>(row) : null;
  });
}

async function getProfileOrThrow() {
  const profile = await getProfile();
  if (!profile) throw new Error("You're signed out. Please sign in again.");
  return profile;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

// Trim names, clamp numbers, drop empty sets and exercises. A set is kept if it
// records reps or weight (weight 0 = bodyweight).
function cleanExercises(exercises: LoggedExercise[]): LoggedExercise[] {
  return exercises
    .map((exercise) => ({
      name: exercise.name.trim(),
      ...(exercise.kind ? { kind: exercise.kind } : {}),
      ...(exercise.comfort ? { comfort: exercise.comfort } : {}),
      sets: exercise.sets
        .map((set) => ({
          reps: Math.max(0, Math.round(set.reps)),
          weight: Math.max(0, set.weight),
        }))
        .filter((set) => set.reps > 0 || set.weight > 0),
    }))
    .filter((exercise) => exercise.name.length > 0 && exercise.sets.length > 0);
}

function validatedExercises(exercises: LoggedExercise[], name: string | undefined, label: string) {
  const cleaned = cleanExercises(exercises);
  assertExerciseListWithinLimits(cleaned);
  if (name !== undefined) assertMaxLength(name.trim(), LIMITS.nameLength, `${label} name`);
  if (cleaned.length === 0) throw new Error("Add at least one exercise with a set");
  return cleaned;
}

// ---------------------------------------------------------------------------
// users
// ---------------------------------------------------------------------------

const users = {
  /** Profile + display name/photo from the auth account, weights in display units. */
  async me() {
    const [profile, user] = await Promise.all([getProfile(), getSessionUser()]);
    if (!profile || !user) return null;
    const metadata = user.user_metadata ?? {};
    const fullName: string = metadata.full_name ?? metadata.name ?? "";
    const [firstFromFull, ...restOfFull] = fullName.split(" ").filter(Boolean);
    return {
      ...profile,
      firstName: (metadata.first_name as string | undefined) || firstFromFull || undefined,
      lastName: (metadata.last_name as string | undefined) || restOfFull.join(" ") || undefined,
      email: user.email ?? "",
      imageUrl: (metadata.avatar_url ?? metadata.picture) as string | undefined,
      bodyWeight:
        profile.bodyWeight !== undefined ? toDisplayWeight(profile, profile.bodyWeight) : undefined,
      goalWeight:
        profile.goalWeight !== undefined ? toDisplayWeight(profile, profile.goalWeight) : undefined,
    };
  },

  /** Switch the unit weights are SHOWN in. Stored data is never touched. */
  async setUnits({ units }: { units: WeightUnits }) {
    const profile = await getProfileOrThrow();
    unwrap(await getSupabase().from("profiles").update({ units }).eq("id", profile._id));
  },

  async setPreferences({
    weeklyGoal,
    restSeconds,
    bodyWeight,
  }: {
    weeklyGoal?: number;
    restSeconds?: number;
    bodyWeight?: number;
  }) {
    const profile = await getProfileOrThrow();
    const changes: Row = {};
    if (weeklyGoal !== undefined) {
      assertNumberInRange(weeklyGoal, 14, "Weekly goal");
      changes.weekly_goal = Math.min(14, Math.max(1, Math.round(weeklyGoal)));
    }
    if (restSeconds !== undefined) {
      assertNumberInRange(restSeconds, 600, "Rest time");
      changes.rest_seconds = Math.min(600, Math.max(15, Math.round(restSeconds)));
    }
    if (bodyWeight !== undefined) {
      assertNumberInRange(bodyWeight, LIMITS.maxBodyWeight, "Body weight");
      changes.body_weight = toStoredWeight(profile, Math.max(0, round1(bodyWeight)));
    }
    unwrap(await getSupabase().from("profiles").update(changes).eq("id", profile._id));
  },

  /** Owned equipment, areas to be gentle with, body-weight goal (0 clears it). */
  async setBeginnerPreferences({
    equipment,
    sensitiveAreas,
    goalWeight,
  }: {
    equipment?: string[];
    sensitiveAreas?: string[];
    goalWeight?: number;
  }) {
    const profile = await getProfileOrThrow();
    const changes: Row = {};
    if (equipment !== undefined) {
      changes.equipment = keepAllowedValues(equipment, ALLOWED_EQUIPMENT);
    }
    if (sensitiveAreas !== undefined) {
      changes.sensitive_areas = keepAllowedValues(sensitiveAreas, ALLOWED_SENSITIVE_AREAS);
    }
    if (goalWeight !== undefined) {
      assertNumberInRange(goalWeight, LIMITS.maxBodyWeight, "Goal weight");
      changes.goal_weight = goalWeight > 0 ? toStoredWeight(profile, round1(goalWeight)) : null;
    }
    unwrap(await getSupabase().from("profiles").update(changes).eq("id", profile._id));
  },
};

// ---------------------------------------------------------------------------
// workouts
// ---------------------------------------------------------------------------

// Every screen asks for the same recent list so they share one cached result.
const RECENT_WORKOUT_LIMIT = 300;

async function workoutsForDisplay(rows: Row[]) {
  const profile = await getProfile();
  if (!profile) return [];
  return rows.map((row) => withDisplayExercises(profile, fromRow<Workout>(row)));
}

const workouts = {
  async listForUser() {
    const rows = unwrapRows(
      await getSupabase()
        .from("workouts")
        .select("*")
        .order("date", { ascending: false })
        .limit(RECENT_WORKOUT_LIMIT),
    );
    return workoutsForDisplay(rows);
  },

  async listAllForExport() {
    const rows = await fetchAllRows((from, to) =>
      getSupabase().from("workouts").select("*").order("date", { ascending: false }).range(from, to),
    );
    return workoutsForDisplay(rows);
  },

  async getById({ workoutId }: { workoutId: string }) {
    const { data: row } = await getSupabase()
      .from("workouts")
      .select("*")
      .eq("id", workoutId)
      .maybeSingle();
    if (!row) return null;
    const [workout] = await workoutsForDisplay([row]);
    return workout ?? null;
  },

  async create({
    name,
    date,
    durationSec,
    exercises,
  }: {
    name?: string;
    date?: number;
    durationSec?: number;
    exercises: LoggedExercise[];
  }) {
    const profile = await getProfileOrThrow();
    const cleaned = validatedExercises(exercises, name, "Workout");
    const created = unwrap(
      await getSupabase()
        .from("workouts")
        .insert({
          name: name?.trim() || "Workout",
          date: date ?? Date.now(),
          duration_sec:
            durationSec !== undefined && durationSec > 0 ? Math.round(durationSec) : null,
          exercises: exercisesToStored(profile, cleaned),
        })
        .select("id")
        .single(),
    );
    return (created as { id: string }).id;
  },

  async update({
    workoutId,
    name,
    exercises,
  }: {
    workoutId: string;
    name?: string;
    exercises: LoggedExercise[];
  }) {
    const profile = await getProfileOrThrow();
    const cleaned = validatedExercises(exercises, name, "Workout");
    const changes: Row = { exercises: exercisesToStored(profile, cleaned) };
    if (name?.trim()) changes.name = name.trim();
    unwrap(await getSupabase().from("workouts").update(changes).eq("id", workoutId));
  },

  async remove({ workoutId }: { workoutId: string }) {
    unwrap(await getSupabase().from("workouts").delete().eq("id", workoutId));
  },
};

// ---------------------------------------------------------------------------
// templates (capped at 5 per user by a database trigger)
// ---------------------------------------------------------------------------

async function templatesForDisplay(rows: Row[]) {
  const profile = await getProfile();
  if (!profile) return [];
  return rows.map((row) => withDisplayExercises(profile, fromRow<Template>(row)));
}

const templates = {
  async list() {
    const rows = unwrapRows(
      await getSupabase().from("templates").select("*").order("created_at", { ascending: false }),
    );
    return templatesForDisplay(rows);
  },

  async getById({ templateId }: { templateId: string }) {
    const { data: row } = await getSupabase()
      .from("templates")
      .select("*")
      .eq("id", templateId)
      .maybeSingle();
    if (!row) return null;
    const [template] = await templatesForDisplay([row]);
    return template ?? null;
  },

  async create({ name, exercises }: { name?: string; exercises: LoggedExercise[] }) {
    const profile = await getProfileOrThrow();
    const cleaned = validatedExercises(exercises, name, "Template");
    const created = unwrap(
      await getSupabase()
        .from("templates")
        .insert({
          name: name?.trim() || "Template",
          exercises: exercisesToStored(profile, cleaned),
          created_at: Date.now(),
        })
        .select("id")
        .single(),
    );
    return (created as { id: string }).id;
  },

  async update({
    templateId,
    name,
    exercises,
  }: {
    templateId: string;
    name?: string;
    exercises: LoggedExercise[];
  }) {
    const profile = await getProfileOrThrow();
    const cleaned = validatedExercises(exercises, name, "Template");
    const changes: Row = { exercises: exercisesToStored(profile, cleaned) };
    if (name?.trim()) changes.name = name.trim();
    unwrap(await getSupabase().from("templates").update(changes).eq("id", templateId));
  },

  async remove({ templateId }: { templateId: string }) {
    unwrap(await getSupabase().from("templates").delete().eq("id", templateId));
  },
};

// ---------------------------------------------------------------------------
// bodyEntries
// ---------------------------------------------------------------------------

const RECENT_ENTRY_LIMIT = 365;

async function bodyEntriesForDisplay(rows: Row[]) {
  const profile = await getProfile();
  if (!profile) return [];
  return rows.map((row) => {
    const entry = fromRow<BodyEntry>(row);
    return { ...entry, weight: toDisplayWeight(profile, entry.weight) };
  });
}

function cleanMeasurements(measurements: Measurements | undefined) {
  if (!measurements) return null;
  const cleaned: Record<string, number> = {};
  for (const [part, value] of Object.entries(measurements)) {
    if (typeof value === "number" && value > 0) cleaned[part] = value;
  }
  return Object.keys(cleaned).length ? cleaned : null;
}

const bodyEntries = {
  async listForUser() {
    const rows = unwrapRows(
      await getSupabase()
        .from("body_entries")
        .select("*")
        .order("date", { ascending: false })
        .limit(RECENT_ENTRY_LIMIT),
    );
    return bodyEntriesForDisplay(rows);
  },

  async listAllForExport() {
    const rows = await fetchAllRows((from, to) =>
      getSupabase()
        .from("body_entries")
        .select("*")
        .order("date", { ascending: false })
        .range(from, to),
    );
    return bodyEntriesForDisplay(rows);
  },

  /** Most recent logged body weight (display units), or null. */
  async latestWeight() {
    const rows = unwrapRows(
      await getSupabase()
        .from("body_entries")
        .select("*")
        .order("date", { ascending: false })
        .limit(1),
    );
    const [latestEntry] = await bodyEntriesForDisplay(rows);
    return latestEntry ? latestEntry.weight : null;
  },

  async create({
    weight,
    date,
    notes,
    measurements,
  }: {
    weight: number;
    date?: number;
    notes?: string;
    measurements?: Measurements;
  }) {
    const profile = await getProfileOrThrow();
    if (!(weight > 0)) throw new Error("Enter a valid weight");
    assertNumberInRange(weight, LIMITS.maxBodyWeight, "Weight");
    if (notes !== undefined) assertMaxLength(notes.trim(), LIMITS.notesLength, "Notes");
    assertMeasurementsWithinLimits(measurements);
    unwrap(
      await getSupabase()
        .from("body_entries")
        .insert({
          date: date ?? Date.now(),
          weight: toStoredWeight(profile, weight),
          notes: notes?.trim() || null,
          measurements: cleanMeasurements(measurements),
        }),
    );
  },

  async update({
    entryId,
    weight,
    notes,
    measurements,
  }: {
    entryId: string;
    weight?: number;
    notes?: string;
    measurements?: Measurements;
  }) {
    const profile = await getProfileOrThrow();
    const changes: Row = {};
    if (weight !== undefined) {
      if (!(weight > 0)) throw new Error("Enter a valid weight");
      assertNumberInRange(weight, LIMITS.maxBodyWeight, "Weight");
      changes.weight = toStoredWeight(profile, weight);
    }
    if (notes !== undefined) {
      assertMaxLength(notes.trim(), LIMITS.notesLength, "Notes");
      changes.notes = notes.trim() || null;
    }
    assertMeasurementsWithinLimits(measurements);
    if (measurements !== undefined) changes.measurements = cleanMeasurements(measurements);
    unwrap(await getSupabase().from("body_entries").update(changes).eq("id", entryId));
  },

  async remove({ entryId }: { entryId: string }) {
    unwrap(await getSupabase().from("body_entries").delete().eq("id", entryId));
  },
};

// ---------------------------------------------------------------------------
// exercises (read-only library)
// ---------------------------------------------------------------------------

const LIBRARY_COLUMNS = "id, name, muscle_group, equipment, mechanic, level, images, has_detail";

const exercises = {
  /** Slim projection for pickers/lists: one thumbnail, no instructions. */
  async list() {
    // ponytail: one request; PostgREST's default 1000-row cap fits the ~870-row
    // library. Page with fetchAllRows if the library grows past it.
    const rows = unwrapRows(await getSupabase().from("exercises").select(LIBRARY_COLUMNS).order("name"));
    return rows.map((row) => {
      const exercise = fromRow<Exercise>(row);
      return {
        _id: exercise._id,
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        equipment: exercise.equipment,
        mechanic: exercise.mechanic,
        level: exercise.level,
        image: exercise.images?.[0],
        hasDetail: exercise.hasDetail ?? false,
      };
    });
  },

  /** Full record by name — logged exercises are stored by name, not id. */
  async getByName({ name }: { name: string }) {
    const { data: row } = await getSupabase()
      .from("exercises")
      .select("*")
      .eq("name", name)
      .limit(1)
      .maybeSingle();
    return row ? fromRow<Exercise>(row) : null;
  },

  async getById({ id }: { id: string }) {
    const { data: row } = await getSupabase().from("exercises").select("*").eq("id", id).maybeSingle();
    return row ? fromRow<Exercise>(row) : null;
  },
};

// ---------------------------------------------------------------------------
// swaps: "swap for a gentler move"
// 1. A hand-picked list is checked first (names must match the Free Exercise DB).
// 2. Otherwise, beginner moves for the same muscle group, filtered by the
//    user's equipment and sensitive areas.
// ---------------------------------------------------------------------------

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
const SWAP_COLUMNS = "id, name, equipment, level, images, muscle_group";

function isRiskyFor(exerciseName: string, sensitiveAreas: string[]) {
  const lowerName = exerciseName.toLowerCase();
  return sensitiveAreas.some((area) =>
    (AREA_RISK_WORDS[area] ?? []).some((word) => lowerName.includes(word)),
  );
}

const swaps = {
  async suggest({ exerciseName }: { exerciseName: string }) {
    const profile = await getProfile();
    const sensitiveAreas = profile?.sensitiveAreas ?? [];
    const hasEquipmentPreference = (profile?.equipment?.length ?? 0) > 0;
    // Bodyweight is always available.
    const ownedEquipment = new Set([...(profile?.equipment ?? []), "body only"]);
    const canUse = (equipment: string | undefined) =>
      !hasEquipmentPreference || !equipment || ownedEquipment.has(equipment);

    const curatedNames = CURATED_SWAPS[exerciseName] ?? [];
    const [curatedRows, currentRows] = await Promise.all([
      curatedNames.length
        ? getSupabase().from("exercises").select(SWAP_COLUMNS).in("name", curatedNames)
        : Promise.resolve({ data: [] as Row[], error: null }),
      getSupabase().from("exercises").select(SWAP_COLUMNS).eq("name", exerciseName).limit(1),
    ]);
    // Keep the curated order (the .in() query returns rows in any order).
    const curatedByName = new Map(
      unwrapRows(curatedRows).map((row) => [row.name as string, fromRow<Exercise>(row)]),
    );
    const curated = curatedNames
      .map((name) => curatedByName.get(name))
      .filter((exercise): exercise is Exercise => exercise !== undefined)
      .filter((exercise) => !isRiskyFor(exercise.name, sensitiveAreas));
    const current = unwrapRows(currentRows)[0] ? fromRow<Exercise>(unwrapRows(currentRows)[0]) : null;

    let suggestions = curated;
    if (curated.length < MAX_SUGGESTIONS && current?.muscleGroup) {
      const curatedIds = new Set(curated.map((exercise) => exercise._id));
      const beginnerRows = unwrapRows(
        await getSupabase()
          .from("exercises")
          .select(SWAP_COLUMNS)
          .eq("muscle_group", current.muscleGroup)
          .eq("level", "beginner"),
      );
      const sameMuscleBeginnerMoves = beginnerRows
        .map((row) => fromRow<Exercise>(row))
        .filter(
          (exercise) =>
            exercise.name !== exerciseName &&
            !curatedIds.has(exercise._id) &&
            canUse(exercise.equipment) &&
            !isRiskyFor(exercise.name, sensitiveAreas),
        );
      suggestions = [...curated, ...sameMuscleBeginnerMoves];
    }

    return suggestions.slice(0, MAX_SUGGESTIONS).map((exercise) => ({
      _id: exercise._id,
      name: exercise.name,
      equipment: exercise.equipment,
      level: exercise.level,
      image: exercise.images?.[0],
    }));
  },
};

export const api = { users, workouts, templates, bodyEntries, exercises, swaps };
