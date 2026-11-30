/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as bodyEntries from "../bodyEntries.js";
import type * as checkins from "../checkins.js";
import type * as exercises from "../exercises.js";
import type * as exercisesSeed from "../exercisesSeed.js";
import type * as limits from "../limits.js";
import type * as model from "../model.js";
import type * as swaps from "../swaps.js";
import type * as templates from "../templates.js";
import type * as units from "../units.js";
import type * as users from "../users.js";
import type * as workouts from "../workouts.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  bodyEntries: typeof bodyEntries;
  checkins: typeof checkins;
  exercises: typeof exercises;
  exercisesSeed: typeof exercisesSeed;
  limits: typeof limits;
  model: typeof model;
  swaps: typeof swaps;
  templates: typeof templates;
  units: typeof units;
  users: typeof users;
  workouts: typeof workouts;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
