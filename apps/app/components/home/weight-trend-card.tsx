import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";

const SPARKLINE_WIDTH = 240;
const SPARKLINE_HEIGHT = 56;
const SPARKLINE_PADDING = 4;

type TrendPoint = { date: number; weight: number };

function buildSparklinePath(points: TrendPoint[]) {
  if (points.length < 2) return "";
  const weights = points.map((point) => point.weight);
  const lowest = Math.min(...weights);
  const highest = Math.max(...weights);
  const range = Math.max(1, highest - lowest);
  const usableHeight = SPARKLINE_HEIGHT - SPARKLINE_PADDING * 2;
  const stepX = SPARKLINE_WIDTH / (points.length - 1);

  return points
    .map((point, index) => {
      const x = index * stepX;
      const y =
        SPARKLINE_PADDING + usableHeight - ((point.weight - lowest) / range) * usableHeight;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function progressMessage(current: number, goal: number | undefined, start: number) {
  if (!goal) return "Set a goal weight in Settings to track it here.";
  const remaining = Math.round(Math.abs(current - goal) * 10) / 10;
  if (remaining < 0.5) return "You're at your goal. Amazing!";
  const movedTowardGoal = Math.abs(start - goal) - Math.abs(current - goal);
  if (movedTowardGoal > 0) return `${remaining} to go. The trend is heading the right way.`;
  return `${remaining} to go. Slow and steady wins.`;
}

// Body-weight trend using a smoothed (7-entry average) line, so day-to-day
// fluctuations don't discourage anyone.
export function WeightTrendCard({
  trend,
  goalWeight,
  unit,
}: {
  trend: TrendPoint[];
  goalWeight?: number;
  unit: string;
}) {
  const latest = trend[trend.length - 1];
  const first = trend[0];
  if (!latest || !first) return null;

  const sparklinePath = buildSparklinePath(trend);

  return (
    <section
      aria-label="Body weight trend"
      className="rounded-card border border-border bg-card p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Body weight</h2>
          <p className="mt-1 text-base">
            <span className="font-display text-3xl font-bold tabular-nums">
              {latest.weight}
            </span>{" "}
            <span className="text-muted-foreground">{unit}</span>
            {goalWeight ? (
              <span className="text-muted-foreground">
                {" "}
                · Goal {goalWeight} {unit}
              </span>
            ) : null}
          </p>
        </div>
        <Link
          href="/body"
          className="flex min-h-11 items-center gap-1 text-sm font-semibold text-accent hover:text-accent-strong"
        >
          Log
          <ArrowRight weight="bold" className="size-4" />
        </Link>
      </div>

      {sparklinePath && (
        <svg
          viewBox={`0 0 ${SPARKLINE_WIDTH} ${SPARKLINE_HEIGHT}`}
          preserveAspectRatio="none"
          className="mt-3 h-14 w-full"
          role="img"
          aria-label={`Smoothed trend from ${first.weight} to ${latest.weight} ${unit}`}
        >
          <path
            d={sparklinePath}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      <p className="mt-2 text-sm text-muted-foreground">
        {progressMessage(latest.weight, goalWeight, first.weight)}
      </p>
    </section>
  );
}
