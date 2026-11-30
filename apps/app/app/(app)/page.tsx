"use client";

import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { computeStreak } from "@/lib/streak";
import { startOfWeek } from "@/lib/date";
import { DRAFT_KEY } from "@/lib/workout-session";
import {
  estimatePlanMinutes,
  greetingFor,
  movingAverageWeights,
  pickUpNextPlan,
} from "@/lib/today";
import { UpNextCard } from "@/components/home/up-next-card";
import { WeeklyRingCard } from "@/components/home/weekly-ring-card";
import { WeightTrendCard } from "@/components/home/weight-trend-card";

const DEFAULT_WEEKLY_GOAL = 4; // target workouts per week (until the user sets one)
const TREND_ENTRY_LIMIT = 60;

// .container-page sets the gutters; the inner column keeps cards a readable width.
const pageStyles = "container-page py-8";
const columnStyles = "mx-auto flex w-full max-w-2xl flex-col gap-5";

// Today: what to do next, how the week is going, and the body-weight trend.
export default function TodayPage() {
  const me = useQuery(api.users.me, {});
  const workouts = useQuery(api.workouts.listForUser, {});
  const plans = useQuery(api.templates.list, {});
  const checkins = useQuery(api.checkins.listForUser, {});
  const bodyEntries = useQuery(api.bodyEntries.listForUser, {});

  const [hasDraft, setHasDraft] = useState(false);
  useEffect(() => {
    try {
      setHasDraft(!!localStorage.getItem(DRAFT_KEY));
    } catch {
      /* ignore */
    }
  }, []);

  // Hold the page until the user row and workouts have loaded.
  if (!me || workouts === undefined) return <TodaySkeleton />;

  const weeklyGoal = me.weeklyGoal ?? DEFAULT_WEEKLY_GOAL;
  const weekStart = startOfWeek(Date.now());
  const workoutsThisWeek = workouts.filter((workout) => workout.date >= weekStart);

  // Streak counts workouts AND recovery check-ins (rest / cardio / stretching).
  const activeDates = [
    ...workouts.map((workout) => workout.date),
    ...(checkins ?? []).map((checkin) => checkin.date),
  ];
  const streakDays = computeStreak(activeDates);

  const nextPlan = plans ? pickUpNextPlan(plans, workouts) : null;
  const upNextPlan = nextPlan
    ? {
        _id: nextPlan._id,
        name: nextPlan.name,
        exerciseCount: nextPlan.exercises.length,
        estimatedMinutes: estimatePlanMinutes(nextPlan),
      }
    : null;

  // Shares the Body page's cached list; the trend only needs the newest entries.
  const recentBodyEntries = (bodyEntries ?? []).slice(0, TREND_ENTRY_LIMIT);
  const weightTrend = movingAverageWeights(recentBodyEntries);
  const hasWeightEntries = weightTrend.length > 0;
  const firstName = me.firstName ?? "there";
  const greeting = greetingFor(new Date().getHours());

  return (
    <div className={pageStyles}>
      <div className={columnStyles}>
      <header>
        {/* Server and browser clocks can differ by an hour; that's fine here. */}
        <p suppressHydrationWarning className="text-base text-muted-foreground">
          {greeting},
        </p>
        <h1 className="font-display text-4xl font-bold">{firstName}</h1>
      </header>

      {plans !== undefined && (
        <UpNextCard plan={upNextPlan} isResuming={hasDraft} />
      )}

      <WeeklyRingCard
        workoutsThisWeek={workoutsThisWeek.length}
        weeklyGoal={weeklyGoal}
        streakDays={streakDays}
      />

      {hasWeightEntries && (
        <WeightTrendCard
          trend={weightTrend}
          goalWeight={me.goalWeight}
          unit={me.units}
        />
      )}
      </div>
    </div>
  );
}

function TodaySkeleton() {
  return (
    <div className={pageStyles}>
      <div className={`${columnStyles} animate-pulse`}>
      <div className="flex flex-col gap-2">
        <div className="h-4 w-28 rounded bg-muted" />
        <div className="h-10 w-44 rounded-lg bg-muted" />
      </div>
      <div className="h-52 rounded-card bg-muted" />
      <div className="h-36 rounded-card border border-border bg-card" />
      </div>
    </div>
  );
}
