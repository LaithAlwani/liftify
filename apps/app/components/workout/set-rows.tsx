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
  "flex min-w-0 flex-1 items-center justify-between rounded-field border border-border-strong bg-card p-1";
const stepperButtonStyles =
  "flex size-8 shrink-0 items-center justify-center rounded-field bg-muted text-bright transition-[filter] hover:brightness-125";
const stepperInputStyles =
  "min-w-0 flex-1 bg-transparent text-center font-display text-2xl font-black tabular-nums focus:outline-none";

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
    <div className="flex items-center gap-3 px-4 py-1.5 opacity-55">
      <span className="w-7 text-center font-display text-sm font-extrabold text-muted-foreground">
        {index + 1}
      </span>
      <span className="flex-1 text-center font-display text-lg font-extrabold tabular-nums">
        {set.reps || 0}
      </span>
      <span className="flex-1 text-center font-display text-lg font-extrabold tabular-nums">
        {set.weight || 0}
        <span className="font-mono text-label font-normal text-muted-foreground">
          {" "}
          {unit}
        </span>
      </span>
      <span className="flex w-9 justify-end">
        <button
          type="button"
          onClick={onUndo}
          aria-label={`Mark set ${index + 1} incomplete`}
          className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground"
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
  value,
  inputMode,
  onChange,
  onStep,
  step,
}: {
  label: string;
  value: string;
  inputMode: "numeric" | "decimal";
  onChange: (text: string) => void;
  onStep: (delta: number) => void;
  step: number;
}) {
  return (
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
  );
}

// The set being worked on: reps/weight steppers, a done check, repeat-last.
export function OpenSetRow({
  index,
  set,
  previousSet,
  bestWeight,
  weightStep,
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

  return (
    <div className="mx-3 mb-3 rounded-card border border-accent bg-surface-3 p-3 shadow-[0_0_0_3px_rgba(215,242,74,0.1)]">
      <div className="flex items-center gap-2">
        <span className="w-7 text-center font-display text-base font-black text-accent">
          {setNumber}
        </span>
        <NumberStepper
          label={`set ${setNumber} reps`}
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
        <span className="flex w-9 justify-end">
          <button
            type="button"
            onClick={onDone}
            disabled={!canFinishSet(set)}
            title={canFinishSet(set) ? undefined : "Enter reps first"}
            aria-label={`Mark set ${setNumber} complete`}
            className="flex size-9 items-center justify-center rounded-lg border-[1.5px] border-border-strong text-dim transition-colors hover:border-accent hover:text-accent disabled:opacity-40 disabled:hover:border-border-strong disabled:hover:text-dim"
          >
            <Check weight="bold" className="size-4" />
          </button>
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        {previousHasData && previousSet ? (
          <button
            type="button"
            onClick={() =>
              onChange({ reps: previousSet.reps, weight: previousSet.weight })
            }
            className="mono-label flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1.5 text-label text-bright transition-[filter] hover:brightness-125"
          >
            <ArrowCounterClockwise weight="bold" className="size-3" />
            REPEAT LAST · {toNum(previousSet.reps)}×{toNum(previousSet.weight)}
          </button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2">
          <VsBestChip delta={deltaVsBest} />
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove set ${setNumber}`}
              className="flex size-7 items-center justify-center rounded-lg text-dim transition-colors hover:bg-muted hover:text-danger"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
