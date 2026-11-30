import {
  ArrowCounterClockwise,
  Check,
  Minus,
  Plus,
  X,
} from "@phosphor-icons/react";
import { VsBestChip } from "@/components/workout/vs-best-chip";
import {
  canFinishSet,
  round1,
  toNum,
  type SetRow,
} from "@/lib/workout-session";

const stepperStyles =
  "flex min-w-0 items-center justify-between rounded-field border border-border-strong bg-card p-1";
// 44px buttons: big enough to hit mid-set with sweaty thumbs.
const stepperButtonStyles =
  "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-field bg-muted text-bright transition-colors hover:bg-border-strong active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const stepperInputStyles =
  "w-full min-w-0 flex-1 bg-transparent text-center font-display text-2xl font-bold tabular-nums focus:outline-none";
const stepperLabelStyles = "mb-1 block text-label-lg font-medium text-muted-foreground";
const doneButtonStyles =
  "flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-field bg-accent text-base font-semibold text-accent-foreground transition-colors hover:bg-accent-strong active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-muted disabled:text-dim";

// A finished set: dimmed, with a check you can tap to undo it.
export function DoneSetRow({
  index,
  set,
  unit,
  onUndo,
}: {
  index: number;
  set: SetRow;
  unit: string;
  onUndo: () => void;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-1 opacity-70">
      <span className="w-7 text-center font-display text-sm font-semibold text-muted-foreground">
        {index + 1}
      </span>
      <span className="flex-1 text-center font-display text-lg font-semibold tabular-nums">
        {set.reps || 0}
      </span>
      <span className="flex-1 text-center font-display text-lg font-semibold tabular-nums">
        {set.weight || 0}
        <span className="text-label font-normal text-muted-foreground">
          {" "}
          {unit}
        </span>
      </span>
      <span className="flex w-9 justify-end">
        <button
          type="button"
          onClick={onUndo}
          aria-label={`Mark set ${index + 1} incomplete`}
          className="flex size-11 cursor-pointer items-center justify-center rounded-field bg-accent/20 text-accent transition-colors hover:bg-accent/30"
        >
          <Check weight="bold" className="size-4" />
        </button>
      </span>
    </div>
  );
}

// One +/- number control used for both reps and weight.
function NumberStepper({
  label,
  visibleLabel,
  value,
  inputMode,
  onChange,
  onStep,
  step,
}: {
  label: string;
  visibleLabel: string;
  value: string;
  inputMode: "numeric" | "decimal";
  onChange: (text: string) => void;
  onStep: (delta: number) => void;
  step: number;
}) {
  return (
    <div className="min-w-0">
      <span aria-hidden className={stepperLabelStyles}>
        {visibleLabel}
      </span>
      <div className={stepperStyles}>
      <button
        type="button"
        onClick={() => onStep(-step)}
        aria-label={`Decrease ${label}`}
        className={stepperButtonStyles}
      >
        <Minus weight="bold" className="size-3.5" />
      </button>
      <input
        inputMode={inputMode}
        placeholder="0"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className={stepperInputStyles}
      />
      <button
        type="button"
        onClick={() => onStep(step)}
        aria-label={`Increase ${label}`}
        className={stepperButtonStyles}
      >
        <Plus weight="bold" className="size-3.5" />
      </button>
      </div>
    </div>
  );
}

// The set being worked on: labelled reps/weight steppers, a big Done button,
// and a one-tap "same as last set".
export function OpenSetRow({
  index,
  set,
  previousSet,
  bestWeight,
  weightStep,
  repsLabel,
  weightLabel,
  canRemove,
  onChange,
  onDone,
  onRemove,
}: {
  index: number;
  set: SetRow;
  previousSet: SetRow | null;
  bestWeight?: number;
  weightStep: number;
  repsLabel: string;
  weightLabel: string;
  canRemove: boolean;
  onChange: (patch: Partial<SetRow>) => void;
  onDone: () => void;
  onRemove: () => void;
}) {
  const setNumber = index + 1;
  const deltaVsBest =
    bestWeight !== undefined && set.weight.trim() !== ""
      ? toNum(set.weight) - bestWeight
      : null;
  const previousHasData =
    !!previousSet &&
    (previousSet.reps.trim() !== "" || previousSet.weight.trim() !== "");
  const isReadyToFinish = canFinishSet(set);

  return (
    <div className="mx-3 mb-3 rounded-card border border-accent/60 bg-surface-3 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-accent">Set {setNumber}</span>
        <div className="flex items-center gap-1">
          <VsBestChip delta={deltaVsBest} />
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove set ${setNumber}`}
              className="flex size-11 cursor-pointer items-center justify-center rounded-field text-dim transition-colors hover:bg-muted hover:text-danger"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <NumberStepper
          label={`set ${setNumber} reps`}
          visibleLabel={repsLabel}
          value={set.reps}
          inputMode="numeric"
          step={1}
          onChange={(reps) => onChange({ reps })}
          onStep={(delta) =>
            onChange({ reps: String(Math.max(0, toNum(set.reps) + delta)) })
          }
        />
        <NumberStepper
          label={`set ${setNumber} weight`}
          visibleLabel={weightLabel}
          value={set.weight}
          inputMode="decimal"
          step={weightStep}
          onChange={(weight) => onChange({ weight })}
          onStep={(delta) =>
            onChange({
              weight: String(Math.max(0, round1(toNum(set.weight) + delta))),
            })
          }
        />
      </div>

      <div className="mt-3 flex items-center gap-2">
        {previousHasData && previousSet && (
          <button
            type="button"
            onClick={() =>
              onChange({ reps: previousSet.reps, weight: previousSet.weight })
            }
            className="flex h-12 cursor-pointer items-center gap-1.5 rounded-field bg-muted px-3 text-sm font-medium text-bright transition-colors hover:bg-border-strong"
          >
            <ArrowCounterClockwise weight="bold" className="size-4" />
            Same as last
          </button>
        )}
        <button
          type="button"
          onClick={onDone}
          disabled={!isReadyToFinish}
          aria-label={`Mark set ${setNumber} complete`}
          className={doneButtonStyles}
        >
          <Check weight="bold" className="size-5" />
          {isReadyToFinish ? "Done" : "Enter reps first"}
        </button>
      </div>
    </div>
  );
}
