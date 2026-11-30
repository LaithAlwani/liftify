import Link from "next/link";
import { ArrowRight, Clock, Play } from "@phosphor-icons/react";
import { buttonClass } from "@/components/ui/button";

const cardStyles =
  "flex flex-col gap-4 rounded-card border border-accent/40 bg-gradient-to-br from-accent/10 to-card p-5";

type UpNextPlan = {
  _id: string;
  name: string;
  exerciseCount: number;
  estimatedMinutes: number;
};

// The one big thing to do today: start the next workout in your rotation.
export function UpNextCard({
  plan,
  isResuming,
}: {
  plan: UpNextPlan | null;
  isResuming: boolean;
}) {
  if (isResuming) {
    return (
      <section aria-label="Up next" className={cardStyles}>
        <div>
          <p className="text-sm font-medium text-accent">In progress</p>
          <h2 className="mt-1 font-display text-2xl font-bold">
            Pick up where you left off
          </h2>
        </div>
        <Link href="/workout/new" className={buttonClass("display", "lg", "w-full")}>
          <Play weight="fill" className="size-5" />
          Resume workout
        </Link>
      </section>
    );
  }

  if (!plan) {
    return (
      <section aria-label="Up next" className={cardStyles}>
        <div>
          <p className="text-sm font-medium text-accent">Up next</p>
          <h2 className="mt-1 font-display text-2xl font-bold">Your first workout</h2>
          <p className="mt-1 text-base text-muted-foreground">
            Pick a few exercises and log your sets as you go. No pressure.
          </p>
        </div>
        <Link href="/workout/new" className={buttonClass("display", "lg", "w-full")}>
          <Play weight="fill" className="size-5" />
          Start a workout
        </Link>
        <Link
          href="/templates/new"
          className="flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-strong"
        >
          Or make a plan you can repeat
          <ArrowRight weight="bold" className="size-4" />
        </Link>
      </section>
    );
  }

  return (
    <section aria-label="Up next" className={cardStyles}>
      <div>
        <p className="text-sm font-medium text-accent">Up next</p>
        <h2 className="mt-1 font-display text-2xl font-bold">{plan.name}</h2>
        <p className="mt-1 flex items-center gap-1.5 text-base text-muted-foreground">
          <Clock className="size-4" />
          About {plan.estimatedMinutes} min · {plan.exerciseCount}{" "}
          {plan.exerciseCount === 1 ? "exercise" : "exercises"}
        </p>
      </div>
      <Link
        href={`/workout/new?template=${plan._id}`}
        className={buttonClass("display", "lg", "w-full")}
      >
        <Play weight="fill" className="size-5" />
        Start workout
      </Link>
      <div className="flex justify-between gap-2 text-sm">
        <Link
          href="/workout/new"
          className="flex min-h-11 items-center font-medium text-muted-foreground hover:text-foreground"
        >
          Start an empty workout
        </Link>
        <Link
          href="/templates"
          className="flex min-h-11 items-center font-semibold text-accent hover:text-accent-strong"
        >
          My plans
        </Link>
      </div>
    </section>
  );
}
