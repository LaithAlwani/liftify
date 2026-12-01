# CLAUDE.md

> **This file is the source of truth for project rules.** Claude Code auto-loads it every session. Keep entries terse and rule-shaped — not a log. The full plan lives in `PLAN.md` (repo root) — read it before non-trivial decisions.

---

## Project Context

**Mission:** **Liftify** — a mobile-first **web PWA** for fast **weightlifting** tracking with manual body-weight/measurement tracking. The whole product is deliberately tiny: *"Track workouts fast and see progress over time."* Bar for shippable = a new user logs their first workout in **under 30 seconds**, zero onboarding.

**Monetization:** **Free for now** — no subscription, no paywall, no Stripe. Every authenticated user has full access. Passive monetization is only a **Donate** link (Ko-fi). A **paid "Liftify AI" tier is a future phase** — that is when billing gets wired. Do **not** build billing, affiliate/shop pages, or gate features behind a subscription yet. See `PLAN.md` §5.

> **History:** this repo began as an Expo / React Native monorepo with Duolingo-style gamification (XP, levels, achievements, quests). That app was **abandoned and replaced** by this Next.js web PWA. Gamification is **removed**. If you find references to Expo, NativeWind, `apps/mobile`, XP, or subscriptions, they are stale — treat them as bugs/cleanup, not as the design.

**Two products, one monorepo:**
- **`liftify.com`** → marketing site — `apps/marketing` (backend-less Next.js).
- **`app.liftify.com`** → the PWA — **this** package, `apps/app`.

Both live in one npm-workspaces monorepo (GitHub `fitness-tracker`). See the root `CLAUDE.md` for the workspace layout and cross-app commands.

### Stack

- **Next.js 16** App Router + **React 19**, **TypeScript** strict everywhere.
  > ⚠️ This is a **customized Next.js 16** ("NOT the Next.js you know" per `AGENTS.md`). Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (App Router docs under `01-app/`).
- **Tailwind v4** — tokens via `@theme inline` in `app/globals.css`; **no `tailwind.config.*`**. Shared `.container-page` helper.
- **Supabase** Postgres + **Supabase Auth** (email + 6-digit code, Google OAuth) via `@supabase/ssr`. **Cloudflare Turnstile** captcha on sign-in/up (verified by Supabase Auth).
- The browser talks to Postgres directly; **RLS + CHECK constraints are the backend** (`supabase/migrations/`).
- A minimal online-first **service worker** (`public/sw.js`) for install + fast loads. **No push notifications.**
- **@phosphor-icons/react** for icons. **Barlow / Barlow Condensed** (+ Geist Mono for timers) via `next/font/google`.
- **Design: "Calm Performance"**, beginner-first. Dark slate surfaces, an emerald `accent` for actions/progress, and an amber `gentle` accent for swaps/comfort/streaks (tokens in `app/globals.css`). Sentence-case copy, no jargon ("personal best", not "PR"), 44px+ touch targets, labels ≥12px, `prefers-reduced-motion` respected.
- **Plain npm workspaces** — this app is the `apps/app` workspace in the monorepo. No Turborepo. `npm install` runs once at the repo root and hoists a single `node_modules`.

### Project layout

```
apps/app/                        the PWA workspace (this package)
├── app/                         App Router routes
│   ├── (auth)/                  sign-in, sign-up (Supabase Auth + Turnstile)
│   ├── auth/callback/           OAuth code → session exchange
│   ├── (app)/                   today (/), workout/new, workout/[id], library, history, progress, body, templates, settings
│   ├── api/                     route handlers (e.g. delete-account)
│   ├── layout.tsx               Providers + service-worker registration
│   ├── providers.tsx            ToastProvider
│   └── manifest.ts              PWA manifest
├── components/                  ui/ + app-shell, rest-timer, plate-calculator,
│                                exercise-picker, auth/, …
├── lib/                         data.ts (ALL reads/writes), supabase/, units.ts, limits.ts, streak.ts, prs.ts …
├── supabase/                    migrations/*.sql (schema + RLS) + migrations.test.ts (PGlite)
├── scripts/                     seed-exercises.mjs
├── public/                      sw.js, icons, logo
├── proxy.ts                     Supabase session refresh + auth gate (Next 16 renamed middleware → proxy)
└── package.json · tsconfig.json · next.config.ts · PLAN.md · DEPLOY.md
```

### Backend (Supabase) — 5 tables, free app

`profiles` (one per auth user, created by trigger; units/storage_units/weekly_goal/rest_seconds/body_weight/goal_weight + `equipment[]`/`sensitive_areas[]`, **no billing fields**), `exercises` (seeded read-only library from the public-domain **Free Exercise DB**), `workouts` (`exercises` jsonb of per-set `{reps, weight}` + `duration_sec` + optional per-exercise `comfort`), `templates` (**capped at 5 per user** by trigger), `body_entries` (weight + optional measurements jsonb). All user tables: RLS `user_id = auth.uid()`, `on delete cascade` from `auth.users`. Dates are epoch-ms `bigint`. Names/display info come from the auth user's metadata, not `profiles`. Swaps ("gentler move") live in `lib/data.ts`.

### Project structure rules

- **This app is the `apps/app` workspace.** The marketing site is a **separate** workspace at `apps/marketing` — don't import across the two.
- **Schema changes = a new migration file** + matching RLS policy + a case in `supabase/migrations.test.ts`. Never add a user table without RLS.

### Conventions specific to this project

- **Data**: `import { api, useQuery, useMutation, type Doc, type Id } from "@/lib/data"` — same shape as the old Convex hooks (`useQuery` returns `undefined` while loading; pass `"skip"` to not run; every mutation refreshes mounted queries). Add new reads/writes to `lib/data.ts`, not inline Supabase calls in components. The `@/*` alias maps to `apps/app`.
- **Auth gate**: `proxy.ts` refreshes the Supabase session and redirects signed-out users to `/sign-in` (signed-in users away from `/sign-in`/`/sign-up`). The PWA `start_url` is `/`, so it opens on the dashboard or sign-in. Public: `/sign-in`, `/sign-up`, `/auth/callback`.
- **Security headers / CSP** live in `next.config.ts`. A new third-party origin must be added there.
- **Access is auth-only**: the app is free. No subscription checks, no paywall redirects.
- **Styling**: Tailwind v4 utility classes driven by the `@theme inline` tokens in `globals.css`. Don't add a `tailwind.config.*`.
- **Icons**: `@phosphor-icons/react`.

### Authoritative commands

| Action | Command |
|---|---|
| Run the app (dev) | `npm run dev` |
| Type check | `npm run typecheck` |
| Tests (limits + RLS via PGlite) | `npm test` |
| Seed exercise library | `npm run seed:exercises` |
| Lint | `npm run lint` |
| Production build | `npm run build` |

Deploy runbook (Supabase, Google, Turnstile, Vercel): see `DEPLOY.md`.

### Hard "don't"s (deferred, not forgotten)

- **No billing / Stripe / paywall yet.** The app is free. Billing arrives with the paid AI tier (`PLAN.md` §5).
- **Nav is 4 tabs** (Today, Workout, Library, Progress). Body + History are reached from Progress, Templates ("plans") from Today, via `alsoActiveFor` in `components/app-shell.tsx`. Today is deliberately slim (Up Next card, weekly ring + streak, body-weight trend); charts, milestones and recent workouts live on Progress.
- **Removed on purpose (simplification):** admin portal, affiliate shop/gear, push + in-app notifications, onboarding wizard, install prompt, starter-day presets, home dashboard charts, body diagram. Don't reintroduce them without asking.
- **No gamification.** XP/levels/achievements/quests were removed — don't reintroduce them.
- **No HealthKit / Google Fit, no offline writes** in this version. (Workout **templates** now exist — reusable quick-start days, capped at 5 per user.)
- **No `--no-verify`, `--force` git pushes, or destructive resets** without explicit user authorization.

### Environment variables

`apps/app/.env.local` (see `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (server only: delete-account + seed), `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (empty = captcha off), `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_DONATE_URL`.

### Gotchas (append as discovered)

- **Customized Next.js 16.** Don't assume stock Next.js behavior — read `node_modules/next/dist/docs/` first. Middleware lives in **`proxy.ts`** (Next 16 renamed `middleware` → `proxy`); a stray `middleware.ts` won't run.
- **Tailwind v4, no config file.** Design tokens are defined in `app/globals.css` via `@theme inline`. Editing a "theme color" means editing that block, not a `tailwind.config.js`.
- **Supabase client is lazy.** `getSupabase()` is only called in effects/handlers so `next build` works without env vars. Don't create a client at module top level.
- **PostgREST caps responses at 1000 rows.** Use `fetchAllRows` in `lib/data.ts` for anything unbounded (exports).
- **Captcha tokens are single-use.** Remount `<Turnstile key={attempt}>` after each failed auth call.
- **Apostrophes in JS strings.** `&apos;` only decodes inside JSX element children. In plain JS strings (template literals, args to native/browser APIs) it renders literally — always use a real `'`.

---

## Code Style Rules (apply across the app)

## Goal

Build clean, readable, maintainable code that is easy for the user to update later.

The codebase should prioritize:
- Clear variable names
- Simple structure
- Reusable components
- Easy Tailwind styling
- Beginner-friendly readability
- No rushed or overly clever code

---

## Code Style Rules

### 1. Use clear variable names

Do not write unclear shortcuts like:

items.map(a => a.title)

Write this instead:

items.map((item) => item.title)

Better:

const itemTitles = items.map((item) => item.title)

Use names that explain what the data represents.

Good examples:

const userProfile = await getUserProfile()
const activeWorkoutPlan = workoutPlans.find((plan) => plan.isActive)
const completedExercises = exercises.filter((exercise) => exercise.isCompleted)

Bad examples:

const data = await getData()
const x = items.find(i => i.active)
const arr = list.map(a => a.name)

---

### 2. Create variables before rendering

Avoid putting too much logic directly inside JSX.

Bad:

{workouts.filter(w => w.completed).map(w => <p>{w.name}</p>)}

Good:

const completedWorkouts = workouts.filter((workout) => workout.completed)

return (
  <>
    {completedWorkouts.map((workout) => (
      <p key={workout.id}>{workout.name}</p>
    ))}
  </>
)

---

### 3. Keep components small

Each component should have one clear job.

Examples:

WorkoutCard.tsx
ExerciseList.tsx
PrimaryButton.tsx
PageHeader.tsx
UserProfileForm.tsx

Avoid giant files that do everything.

---

### 4. Use Tailwind in a clean way

Tailwind should be easy to edit.

Bad:

<div className="flex items-center justify-between rounded-xl bg-white p-4 shadow-md border border-gray-200 mb-4">

Better:

const cardStyles = "rounded-xl border border-gray-200 bg-white p-4 shadow-md"
const rowStyles = "flex items-center justify-between"

return (
  <div className={`${cardStyles} ${rowStyles}`}>
    ...
  </div>
)

---

### 5. Make styling easy to change

Use shared style constants when possible.

const pageContainerStyles = "mx-auto max-w-5xl px-4 py-6"
const sectionTitleStyles = "text-2xl font-bold text-gray-900"
const mutedTextStyles = "text-sm text-gray-500"

---

### 6. Use reusable UI components

Create reusable components for common UI.

Examples:

Button
Input
Card
Modal
LoadingSpinner
EmptyState
PageHeader

Avoid duplicating styles or layouts.

---

### 7. Use TypeScript properly

Always define clear types.

type Exercise = {
  id: string
  name: string
  sets: number
  reps: string
  restSeconds: number
}

Avoid using any unless absolutely necessary.

---

### 8. Use readable function names

Good:

function calculateWorkoutProgress() {}
function handleSaveProfile() {}
function getCompletedExercises() {}
function formatRestTime() {}

Bad:

function calc() {}
function handleClick() {}
function getData() {}

---

### 9. Separate logic from UI

const hasCompletedWorkout = completedExercises.length > 0
const progressPercentage = calculateProgressPercentage(exercises)

return <WorkoutProgress percentage={progressPercentage} />

---

### 10. Make the app user-editable

The user should be able to change:
- Text
- Colors
- Button labels
- Page sections
- Workout/exercise data
- Navigation items
- Layout spacing

Example:

export const navigationItems = [
  { label: "Home", href: "/" },
  { label: "Workouts", href: "/workouts" },
]

---

### 11. Avoid over-engineering

Prefer simple, readable code over clever code.

---

### 12. File organization

At the repo root (Next.js App Router):

app/            routes (route groups: (auth), (app)), layouts, api/
components/      ui/ + feature components
lib/             web-only helpers
public/          static assets, service worker

Database schema + RLS → `supabase/migrations/`.

Examples:

components/ui/button.tsx
components/app-shell.tsx
lib/streak.ts
lib/date.ts

---

### 13. Comments

Add comments only when they explain why, not what.

Good:

// Keep 2 reps in reserve so beginners do not train to failure.

Bad:

// This maps exercises
const exerciseNames = exercises.map((exercise) => exercise.name)

---

### 14. Error handling

Always handle loading, empty, and error states.

if (isLoading) {
  return <LoadingSpinner />
}

if (errorMessage) {
  return <ErrorMessage message={errorMessage} />
}

if (exercises.length === 0) {
  return <EmptyState message="No exercises found." />
}

---

### 15. Before finishing any task

Checklist:
- Are variable names clear?
- Is JSX readable?
- Are Tailwind classes reusable?
- Are components small?
- Are types defined?
- Can the user easily edit this later?
- Are loading, empty, and error states handled?
- Is the code beginner-friendly?

---

## Final Instruction

Always write code as if another beginner developer will need to open it, understand it, and update it without asking for help.
