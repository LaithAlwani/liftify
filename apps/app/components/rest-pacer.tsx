"use client";

import { ProgressRing } from "@/components/ui/progress-ring";

// One full breath = 4s in + 4s out. Matches the `.animate-breathe` keyframes.
const BREATH_CYCLE_SECONDS = 8;
const INHALE_SECONDS = 4;

const pacerCardStyles =
  "mx-auto flex max-w-md items-center gap-4 rounded-sheet border border-border bg-card p-3 pr-4 shadow-pop";
const smallButtonStyles =
  "flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const skipButtonStyles =
  "flex h-11 cursor-pointer items-center justify-center rounded-full bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function formatRestTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function getBreathingCue(elapsedSeconds: number) {
  const secondsIntoBreath = elapsedSeconds % BREATH_CYCLE_SECONDS;
  return secondsIntoBreath < INHALE_SECONDS
    ? "Breathe in to prepare"
    : "Breathe out on the effort";
}

// The rest timer card: a countdown ring with a soft breathing circle inside,
// so beginners remember to breathe (and not hold their breath) between sets.
export function RestPacer({
  remainingSeconds,
  totalSeconds,
  onAdjust,
  onSkip,
}: {
  remainingSeconds: number;
  totalSeconds: number;
  onAdjust: (deltaSeconds: number) => void;
  onSkip: () => void;
}) {
  const elapsedSeconds = Math.max(0, totalSeconds - remainingSeconds);
  const breathingCue = getBreathingCue(elapsedSeconds);

  return (
    <div
      role="timer"
      aria-label={`Rest: ${formatRestTime(remainingSeconds)} left`}
      className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 px-4 md:bottom-4 md:left-64"
    >
      <div className={pacerCardStyles}>
        <ProgressRing
          value={remainingSeconds}
          max={Math.max(1, totalSeconds)}
          size={84}
          stroke={6}
          label={
            <span className="font-mono text-xl font-semibold">
              {formatRestTime(remainingSeconds)}
            </span>
          }
        >
          {/* Breathing circle: grows on the inhale, shrinks on the exhale. */}
          <span
            aria-hidden
            className="animate-breathe absolute size-14 rounded-full bg-accent/15"
          />
        </ProgressRing>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">Rest</p>
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {breathingCue}
          </p>
          <div className="mt-1.5 flex items-center gap-1">
            <button
              type="button"
              onClick={() => onAdjust(-15)}
              className={smallButtonStyles}
              aria-label="15 seconds less rest"
            >
              −15s
            </button>
            <button
              type="button"
              onClick={() => onAdjust(15)}
              className={smallButtonStyles}
              aria-label="15 seconds more rest"
            >
              +15s
            </button>
            <button type="button" onClick={onSkip} className={skipButtonStyles}>
              I&apos;m ready
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
