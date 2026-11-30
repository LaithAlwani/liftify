import {
  Barbell,
  CaretLeft,
  Pause,
  PencilSimple,
  Play,
} from "@phosphor-icons/react";
import { fmtDuration } from "@/lib/workout-session";
import { LIMITS } from "@/convex/limits";

// Session header: back + editable name + live stats, plus (mobile only) the
// clock pill and plate calculator. Desktop shows those in the session rail.
export function SessionHeader({
  name,
  onNameChange,
  subline,
  elapsedSec,
  running,
  paused,
  onBack,
  onToggleClock,
  onOpenPlateCalculator,
}: {
  name: string;
  onNameChange: (name: string) => void;
  subline: string;
  elapsedSec: number | null;
  running: boolean;
  paused: boolean;
  onBack: () => void;
  onToggleClock: () => void;
  // Omitted for non-barbell users: the button is hidden.
  onOpenPlateCalculator?: () => void;
}) {
  return (
    <header className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to home"
          className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
        >
          <CaretLeft weight="bold" className="size-5" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <input
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              maxLength={LIMITS.nameLength}
              aria-label="Workout name"
              className="min-w-0 flex-1 bg-transparent font-display text-2xl font-bold tracking-tight focus:outline-none"
            />
            <PencilSimple className="size-4 shrink-0 text-dim" />
          </div>
          <p className="mono-label text-label text-muted-foreground">{subline}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 md:hidden">
        {elapsedSec !== null && (
          <button
            type="button"
            onClick={onToggleClock}
            aria-label={paused ? "Resume session timer" : "Pause session timer"}
            title={paused ? "Resume timer" : "Pause timer"}
            className="flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-3 py-2"
          >
            <span
              className={`size-2 rounded-full bg-accent ${
                running ? "animate-pulse-dot" : ""
              }`}
            />
            <span className="font-mono text-base font-semibold tabular-nums text-accent">
              {fmtDuration(elapsedSec)}
            </span>
            {paused ? (
              <Play weight="fill" className="size-3.5 text-accent" />
            ) : (
              <Pause weight="fill" className="size-3.5 text-accent" />
            )}
          </button>
        )}
        {onOpenPlateCalculator && (
          <button
            type="button"
            onClick={onOpenPlateCalculator}
            aria-label="Plate calculator"
            title="Plate calculator"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Barbell weight="bold" className="size-5" />
          </button>
        )}
      </div>
    </header>
  );
}
