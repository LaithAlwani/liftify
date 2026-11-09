"use client";

import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Barbell, Flame } from "@phosphor-icons/react";
import { computeStreak } from "@/lib/streak";
import { startOfDay, startOfWeek } from "@/lib/date";
import { DRAFT_KEY } from "@/lib/workout-session";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { CountUp } from "@/components/ui/count-up";
import { QuickStart } from "@/components/home/quick-start";
import { RecentWorkouts } from "@/components/home/recent-workouts";
import { RecoveryCard } from "@/components/home/recovery-card";
import { StartWorkoutLink } from "@/components/home/start-workout-link";

const DEFAULT_WEEKLY_GOAL = 4; // target workouts per week (until the user sets one)

export default function HomePage() {
  const me = useQuery(api.users.me, {});
  const workouts = useQuery(api.workouts.listForUser, { limit: 120 });
  const templates = useQuery(api.templates.list, {});
  const checkins = useQuery(api.checkins.listForUser, {});

  const [hasDraft, setHasDraft] = useState(false);
  useEffect(() => {
    try {
      setHasDraft(!!localStorage.getItem(DRAFT_KEY));
    } catch {
      /* ignore */
    }
  }, []);

  // Hold the page until the user row exists (avoids a "lifter" name flash)
  // and their workouts have loaded.
  if (!me || workouts === undefined) return <HomeSkeleton />;

  const weeklyGoal = me.weeklyGoal ?? DEFAULT_WEEKLY_GOAL;
  const weekStart = startOfWeek(Date.now());
  const workoutsThisWeek = workouts.filter((workout) => workout.date >= weekStart);

  // Streak counts workouts AND recovery check-ins (rest / cardio / stretching).
  const activeDates = [
    ...workouts.map((workout) => workout.date),
    ...(checkins ?? []).map((checkin) => checkin.date),
  ];
  const streak = computeStreak(activeDates);
  const todayStart = startOfDay(Date.now());
  const isActiveToday = activeDates.some((date) => date >= todayStart);

  return (
    <div className="container-page flex flex-col gap-6 py-8">
      <PageHeader
        eyebrow="Welcome back"
        title={me.firstName ?? "lifter"}
        action={<StartWorkoutLink isResuming={hasDraft} size="compact" />}
      />
      <StartWorkoutLink isResuming={hasDraft} size="large" />

      {templates !== undefined && <QuickStart templates={templates} />}

      <div className="grid grid-cols-2 gap-3">
        <StatCard
          label="This week"
          value={<CountUp value={workoutsThisWeek.length} />}
          unit={`/ ${weeklyGoal}`}
          icon={<Barbell weight="bold" className="size-3" />}
        />
        <StatCard
          label="Streak"
          value={<CountUp value={streak} />}
          unit={streak === 1 ? "day" : "days"}
          icon={<Flame weight="fill" className="size-3" />}
          variant="spark"
        />
      </div>

      {!isActiveToday && <RecoveryCard />}

      <RecentWorkouts workouts={workouts} />
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="container-page flex animate-pulse flex-col gap-6 py-8">
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="h-3 w-24 rounded bg-muted" />
          <div className="h-9 w-44 rounded-lg bg-muted" />
        </div>
        <div className="hidden h-12 w-44 rounded-card bg-muted lg:block" />
      </div>
      <div className="h-28 rounded-card bg-muted lg:hidden" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="h-24 rounded-card border border-border bg-card" />
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <div className="h-3 w-24 rounded bg-muted" />
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-16 rounded-card border border-border bg-card" />
        ))}
      </div>
    </div>
  );
}
