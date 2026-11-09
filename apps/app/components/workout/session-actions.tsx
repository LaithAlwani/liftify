import { Check, FlagCheckered, Trash } from "@phosphor-icons/react";
import { StartWorkoutHero } from "@/components/workout/start-workout-hero";

const finishButtonStyles =
  "flex w-full items-center justify-center gap-2.5 rounded-field bg-accent px-4 py-4 " +
  "font-display text-lg font-black italic tracking-tight text-accent-foreground " +
  "transition-[filter] hover:brightness-105 disabled:pointer-events-none disabled:opacity-50";
const discardButtonStyles =
  "flex w-full items-center justify-center gap-1.5 rounded-field border border-danger/30 px-4 py-3 " +
  "text-sm font-medium text-danger transition-colors hover:bg-danger/10 disabled:opacity-50";

// The primary action (start / finish / save) plus discard. Rendered twice:
// at the bottom of the mobile column and in the desktop session rail.
export function SessionActions({
  variant,
  isEditing,
  workoutStarted,
  saving,
  hasExercises,
  onStart,
  onFinish,
  onDiscard,
}: {
  variant: "mobile" | "rail";
  isEditing: boolean;
  workoutStarted: boolean;
  saving: boolean;
  hasExercises: boolean;
  onStart: () => void;
  onFinish: () => void;
  onDiscard: () => void;
}) {
  const isRail = variant === "rail";
  const showStartHero = !isEditing && !workoutStarted;
  const showDiscard = !isEditing && workoutStarted;
  const finishLabel = isEditing ? "SAVE WORKOUT" : "FINISH WORKOUT";
  const FinishIcon = isEditing ? Check : FlagCheckered;

  return (
    <>
      {showStartHero ? (
        // Kept clickable even with no exercises, so the tap surfaces the
        // "add at least one exercise" note instead of doing nothing.
        <StartWorkoutHero onClick={onStart} size={isRail ? "compact" : "mobile"} />
      ) : (
        <button
          type="button"
          onClick={onFinish}
          disabled={saving || !hasExercises}
          className={`${finishButtonStyles} ${isRail ? "text-base" : ""}`}
        >
          <FinishIcon weight="bold" className="size-5" />
          {finishLabel}
        </button>
      )}
      {showDiscard && (
        <button
          type="button"
          onClick={onDiscard}
          disabled={saving}
          className={discardButtonStyles}
        >
          <Trash weight="bold" className="size-4" />
          {isRail ? "Discard" : "Discard workout"}
        </button>
      )}
    </>
  );
}
