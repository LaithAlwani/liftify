import { Flag, Medal } from "@phosphor-icons/react";
import { shortDate } from "@/lib/date";
import type { MilestoneSummary } from "@/lib/milestones";

const MAX_SHOWN = 6;

// A quiet list of personal milestones plus the next one to aim for.
export function MilestonesCard({ milestones }: { milestones: MilestoneSummary }) {
  const shownMilestones = milestones.reached.slice(0, MAX_SHOWN);

  return (
    <section
      aria-label="Milestones"
      className="rounded-card border border-border bg-card p-5"
    >
      <h2 className="font-display text-xl font-bold">Milestones</h2>

      {milestones.next && (
        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Flag className="size-4 text-accent" />
          Next: {milestones.next.target} workouts ({milestones.next.remaining} to go)
        </p>
      )}

      {shownMilestones.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-3">
          {shownMilestones.map((milestone) => (
            <li key={milestone.id} className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gentle/15 text-gentle">
                <Medal weight="fill" className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-base text-foreground">{milestone.title}</span>
                <span className="text-sm text-muted-foreground">
                  {shortDate(milestone.date)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Finish your first workout to unlock your first milestone.
        </p>
      )}
    </section>
  );
}
