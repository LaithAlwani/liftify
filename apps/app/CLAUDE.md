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
- **Clerk** auth via `@clerk/nextjs` (`ClerkProvider` in the root layout).
- **Convex** database via `convex/react` + `ConvexProviderWithClerk`.
- A minimal online-first **service worker** (`public/sw.js`) for install + fast loads. **No push notifications.**
- **@phosphor-icons/react** for icons. **Barlow / Barlow Condensed** (+ Geist Mono for timers) via `next/font/google`.
- **Design: "Calm Performance"**, beginner-first. Dark slate surfaces, an emerald `accent` for actions/progress, and an amber `gentle` accent for swaps/comfort/streaks (tokens in `app/globals.css`). Sentence-case copy, no jargon ("personal best", not "PR"), 44px+ touch targets, labels ≥12px, `prefers-reduced-motion` respected.
- **Plain npm workspaces** — this app is the `apps/app` workspace in the monorepo. No Turborepo. `npm install` runs once at the repo root and hoists a single `node_modules`.

### Project layout

```
apps/app/                        the PWA workspace (this package)
├── app/                         App Router routes
│   ├── (auth)/                  sign-in, sign-up, sso-callback (custom Clerk forms)
│   ├── (app)/                   today (/), workout/new, workout/[id], library, history, progress, body, templates, settings
│   ├── api/                     route handlers (e.g. delete-account)
│   ├── layout.tsx               ClerkProvider + Providers + service-worker registration
│   ├── providers.tsx            ConvexProviderWithClerk
│   └── manifest.ts              PWA manifest
├── components/                  ui/ + app-shell, rest-timer, plate-calculator,
│                                exercise-picker, auth/, …
├── lib/                         helpers: streak.ts, prs.ts, date.ts, clerk-errors.ts
├── convex/                      Convex backend (5 tables; see schema.ts) + its own tsconfig.json
├── public/                      sw.js, icons, logo
├── proxy.ts                     Clerk middleware (Next 16 renamed middleware → proxy)
└── package.json · tsconfig.json · next.config.ts · PLAN.md · DEPLOY.md
```

### Backend (Convex) — 5 tables, free app

`users` (profile + units/weeklyGoal/restSeconds/bodyWeight/goalWeight + beginner prefs `equipment[]`/`sensitiveAreas[]`, **no billing fields**), `exercises` (seeded read-only library, enriched from the public-domain **Free Exercise DB**), `workouts` (per-set `{reps, weight}` arrays + `durationSec` + optional per-exercise `comfort` great|tight|skip), `templates` (reusable quick-start "days", **capped at 5 per user**), `checkins` (rest/cardio/stretching recovery — feeds streaks), `bodyEntries` (weight + optional measurements). `convex/swaps.ts` suggests "gentler move" alternatives (curated map first, then same-muscle beginner moves filtered by the user's equipment and sensitive areas). There is no `http.ts`, no crons, no admin role.

### Project structure rules

- **This app is the `apps/app` workspace.** App code (`app/`, `components/`, `lib/`) and the Convex backend (`convex/`) live together under `apps/app/`. The old `@liftify/*` packages are gone (the app has its own `lib/prs.ts`). The marketing site is a **separate** workspace at `apps/marketing` — don't import across the two.
- Anything `convex/` imports must stay **pure TypeScript** (no `react`/`next`/DOM) so it bundles in the Convex runtime.

### Conventions specific to this project

- **Imports**: Convex API via `import { api } from "@/convex/_generated/api"`; types via `@/convex/_generated/dataModel`. The `@/*` alias maps to this app's root (`apps/app`), set by `apps/app/tsconfig.json`.
- **Auth gate**: `proxy.ts` at the repo root runs Clerk's `clerkMiddleware()` (**Next 16 renamed `middleware` → `proxy`**), protecting everything except `/sign-in`, `/sign-up`, `/sso-callback`. Custom auth screens (`app/(auth)/`) use `useSignIn`/`useSignUp` with Google OAuth + email-code verification. `AppShell` calls `users.getOrCreateCurrentUser` on first authenticated load.
- **Access is auth-only**: the app is free. No subscription checks, no paywall redirects.
- **Styling**: Tailwind v4 utility classes driven by the `@theme inline` tokens in `globals.css`. Don't add a `tailwind.config.*`.
- **Icons**: `@phosphor-icons/react`.

### Authoritative commands

| Action | Command |
|---|---|
| Run the app (dev) | `npm run dev` |
| Run Convex (codegen + watch) | `npm run convex` |
| Type check (app + convex) | `npm run typecheck` |
| Lint | `npm run lint` |
| Production build | `npm run build` |
| Deploy Convex prod | `npm run convex:deploy` |

Run `npm run dev` and `npm run convex` in two terminals during development (or from the repo root: `npm run dev:app` and `npm run convex`). Deploy runbook: see `DEPLOY.md`.

### Hard "don't"s (deferred, not forgotten)

- **No billing / Stripe / paywall yet.** The app is free. Billing arrives with the paid AI tier (`PLAN.md` §5).
- **Nav is 4 tabs** (Today, Workout, Library, Progress). Body + History are reached from Progress, Templates ("plans") from Today, via `alsoActiveFor` in `components/app-shell.tsx`. Today is deliberately slim (Up Next card, weekly ring + streak, body-weight trend); charts, milestones and recent workouts live on Progress.
- **Removed on purpose (simplification):** admin portal, affiliate shop/gear, push + in-app notifications, onboarding wizard, install prompt, starter-day presets, home dashboard charts, body diagram. Don't reintroduce them without asking.
- **No gamification.** XP/levels/achievements/quests were removed — don't reintroduce them.
- **No HealthKit / Google Fit, no offline writes** in this version. (Workout **templates** now exist — reusable quick-start days, capped at 5 per user.)
- **Don't delete `convex/_generated`** — it's committed so Vercel can build the app without a Convex codegen step.
- **No `--no-verify`, `--force` git pushes, or destructive resets** without explicit user authorization.

### Environment variables

One **`.env.local` in this app's folder** (`apps/app/.env.local`) serves both Next and the Convex CLI (run Convex commands from `apps/app`). App vars: `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_DONATE_URL`. The Convex CLI manages `CONVEX_DEPLOYMENT` / `CONVEX_URL` / `CONVEX_SITE_URL`. Convex deployment env (`npx convex env set`): `CLERK_JWT_ISSUER_DOMAIN`. (Future Stripe keys live on Convex prod only — see `DEPLOY.md`.)

### Gotchas (append as discovered)

- **Customized Next.js 16.** Don't assume stock Next.js behavior — read `node_modules/next/dist/docs/` first. Middleware lives in **`proxy.ts`** (Next 16 renamed `middleware` → `proxy`); a stray `middleware.ts` won't run.
- **Tailwind v4, no config file.** Design tokens are defined in `app/globals.css` via `@theme inline`. Editing a "theme color" means editing that block, not a `tailwind.config.js`.
- **Committed Convex `_generated`.** Vercel builds the app without running Convex codegen, so the generated API types are committed under `convex/_generated`. Run `npm run convex:deploy` to keep prod functions in sync after schema/function changes.
- **Placeholder Convex URL.** `app/providers.tsx` falls back to `https://placeholder.convex.cloud` when `NEXT_PUBLIC_CONVEX_URL` is unset so `next build` never crashes in CI. Real queries need the real URL set.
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

Backend (Convex functions) → `convex/`.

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
