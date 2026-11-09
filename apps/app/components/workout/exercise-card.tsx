import { CaretDown, Plus, Trash, Trophy } from "@phosphor-icons/react";
import type { Id } from "@/convex/_generated/dataModel";
import { IconButton } from "@/components/ui/icon-button";
import { ExerciseThumb } from "@/components/workout/exercise-thumb";
import { HowToButton } from "@/components/workout/how-to-button";
import { ModeControl } from "@/components/workout/mode-control";
import { DoneSetRow, OpenSetRow } from "@/components/workout/set-rows";
import type { Kind } from "@/lib/prs";
import { round1, toNum, type Entry, type SetRow } from "@/lib/workout-session";

export type ExerciseMeta = {
  id: Id<"exercises">;
  image?: string;
  hasDetail: boolean;
  muscleGroup?: string;
  equipment?: string;
};

const collapsedRowStyles =
  "scroll-mt-24 flex items-center gap-3 rounded-card border border-border bg-card p-4";
const activeCardStyles =
  "scroll-mt-24 overflow-hidden rounded-card border border-border-strong bg-card";
const columnHeadStyles = "mono-label text-label text-dim";

type ExerciseCardProps = {
  entry: Entry;
  meta?: ExerciseMeta;
  bestWeight?: number;
  // False while planning: cards are compact rows whose sets can't be opened.
  workoutStarted: boolean;
  isOpen: boolean;
  unit: string;
  bodyWeight: number;
  weightStep: number;
  onToggle: () => void;
  onRemove: () => void;
  onShowDetail: (exerciseId: Id<"exercises">) => void;
  onChangeKind: (kind: Kind | undefined) => void;
  onAddSet: () => void;
  onSetDone: (setId: string, done: boolean) => void;
  onUpdateSet: (setId: string, patch: Partial<SetRow>) => void;
  onRemoveSet: (setId: string) => void;
};

export function ExerciseCard(props: ExerciseCardProps) {
  if (!props.workoutStarted) return <PlanningRow {...props} />;
  if (!props.isOpen) return <CollapsedRow {...props} />;
  return <ActiveCard {...props} />;
}

function tagLineFor(meta?: ExerciseMeta) {
  return [meta?.equipment, meta?.muscleGroup]
    .filter(Boolean)
    .join(" · ")
    .toUpperCase();
}

// Before the workout starts: a compact row with a remove button.
function PlanningRow({ entry, meta, onRemove, onShowDetail }: ExerciseCardProps) {
  const tagLine = tagLineFor(meta);
  return (
    <div id={`ex-${entry.id}`} className={collapsedRowStyles}>
      <ExerciseThumb image={meta?.image} size="sm" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-display text-sm font-extrabold">
          {entry.name}
        </span>
        {tagLine && (
          <span className="mono-label text-label text-muted-foreground">
            {tagLine}
          </span>
        )}
      </span>
      {meta?.hasDetail && (
        <HowToButton name={entry.name} onClick={() => onShowDetail(meta.id)} />
      )}
      <IconButton
        variant="danger"
        onClick={onRemove}
        aria-label={`Remove ${entry.name}`}
        title="Remove exercise"
      >
        <Trash className="size-4" />
      </IconButton>
    </div>
  );
}

// Started but collapsed: a compact row with a one-line summary.
function CollapsedRow({ entry, meta, onToggle, onShowDetail }: ExerciseCardProps) {
  const setCount = entry.sets.length;
  const doneCount = entry.sets.filter((set) => set.done).length;
  const totalReps = entry.sets.reduce((sum, set) => sum + toNum(set.reps), 0);
  const summary =
    doneCount === setCount ? `${totalReps} REPS` : "UP NEXT";

  return (
    <div id={`ex-${entry.id}`} className={collapsedRowStyles}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={false}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <ExerciseThumb image={meta?.image} size="sm" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-display text-sm font-extrabold">
            {entry.name}
          </span>
          <span className="mono-label text-label text-muted-foreground">
            {setCount} {setCount === 1 ? "SET" : "SETS"} · {summary}
          </span>
        </span>
      </button>
      {meta?.hasDetail && (
        <HowToButton name={entry.name} onClick={() => onShowDetail(meta.id)} />
      )}
      <button
        type="button"
        onClick={onToggle}
        aria-label="Expand exercise"
        aria-expanded={false}
        className="shrink-0 text-dim transition-colors hover:text-foreground"
      >
        <CaretDown weight="bold" className="size-5" />
      </button>
    </div>
  );
}

// Started + expanded: the full card with its sets.
function ActiveCard({
  entry,
  meta,
  bestWeight,
  unit,
  bodyWeight,
  weightStep,
  onToggle,
  onRemove,
  onShowDetail,
  onChangeKind,
  onAddSet,
  onSetDone,
  onUpdateSet,
  onRemoveSet,
}: ExerciseCardProps) {
  const tagLine = tagLineFor(meta);
  const repsColumnLabel = entry.kind === "dumbbell" ? "REPS / SIDE" : "REPS";
  const weightColumnLabel =
    entry.kind === "bodyweight"
      ? "+ ADDED"
      : entry.kind === "dumbbell"
        ? "PER HAND"
        : "WEIGHT";

  return (
    <div id={`ex-${entry.id}`} className={activeCardStyles}>
      <div className="flex items-center gap-3 border-b border-muted p-4">
        <ExerciseThumb image={meta?.image} size="lg" />
        <button
          type="button"
          onClick={onToggle}
          aria-expanded
          className="flex min-w-0 flex-1 flex-col text-left"
        >
          <span className="truncate font-display text-base font-extrabold">
            {entry.name}
          </span>
          {tagLine && (
            <span className="mono-label text-label text-muted-foreground">
              {tagLine}
            </span>
          )}
        </button>
        {bestWeight !== undefined && (
          <span className="flex shrink-0 items-center gap-1.5 rounded-lg border border-spark/40 bg-spark/10 px-2 py-1">
            <Trophy weight="fill" className="size-3 text-spark" />
            <span className="mono-label text-label text-spark-lite">
              BEST {round1(bestWeight)}
            </span>
          </span>
        )}
        {meta?.hasDetail && (
          <HowToButton name={entry.name} onClick={() => onShowDetail(meta.id)} />
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-label="Collapse exercise"
          aria-expanded
          className="shrink-0 text-dim transition-colors hover:text-foreground"
        >
          <CaretDown weight="bold" className="size-5 rotate-180" />
        </button>
      </div>

      <ModeControl
        kind={entry.kind}
        bodyWeight={bodyWeight}
        unit={unit}
        onChange={onChangeKind}
      />

      <div className="flex items-center gap-3 px-4 pb-1.5 pt-3">
        <span className={`${columnHeadStyles} w-7`}>SET</span>
        <span className={`${columnHeadStyles} flex-1 text-center`}>
          {repsColumnLabel}
        </span>
        <span className={`${columnHeadStyles} flex-1 text-center`}>
          {weightColumnLabel}
        </span>
        <span className={`${columnHeadStyles} w-9 text-right`}>DONE</span>
      </div>

      {entry.sets.map((set, index) =>
        set.done ? (
          <DoneSetRow
            key={set.id}
            index={index}
            set={set}
            unit={unit}
            onUndo={() => onSetDone(set.id, false)}
          />
        ) : (
          <OpenSetRow
            key={set.id}
            index={index}
            set={set}
            previousSet={index > 0 ? entry.sets[index - 1] : null}
            bestWeight={bestWeight}
            weightStep={weightStep}
            canRemove={entry.sets.length > 1}
            onChange={(patch) => onUpdateSet(set.id, patch)}
            onDone={() => onSetDone(set.id, true)}
            onRemove={() => onRemoveSet(set.id)}
          />
        ),
      )}

      <div className="flex items-center justify-between gap-2 px-4 pb-4 pt-1">
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${entry.name}`}
          title="Remove exercise"
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-medium text-dim transition-colors hover:bg-danger/10 hover:text-danger"
        >
          <Trash weight="bold" className="size-4" />
          Remove
        </button>
        <button
          type="button"
          onClick={onAddSet}
          className="mono-label flex items-center gap-1.5 rounded-full border border-border-strong px-3.5 py-2 text-label-lg text-accent transition-colors hover:bg-accent/10"
        >
          <Plus weight="bold" className="size-3.5" />
          ADD SET
        </button>
      </div>
    </div>
  );
}
