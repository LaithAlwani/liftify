"use client";

import { useState } from "react";
import {
  ArrowsClockwise,
  CaretDown,
  Plus,
  Trash,
  Trophy,
} from "@phosphor-icons/react";
import type { Id } from "@/convex/_generated/dataModel";
import { IconButton } from "@/components/ui/icon-button";
import { ExerciseThumb } from "@/components/workout/exercise-thumb";
import { HowToButton } from "@/components/workout/how-to-button";
import { ComfortCheck } from "@/components/workout/comfort-check";
import { FormPanel } from "@/components/workout/form-panel";
import { ModeControl } from "@/components/workout/mode-control";
import { SwapSheet } from "@/components/workout/swap-sheet";
import { DoneSetRow, OpenSetRow } from "@/components/workout/set-rows";
import type { Kind } from "@/lib/prs";
import { formatEquipment } from "@/lib/exercise-filters";
import {
  round1,
  toNum,
  type Comfort,
  type Entry,
  type SetRow,
} from "@/lib/workout-session";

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
const columnHeadStyles = "text-label font-medium text-dim";
const swapButtonStyles =
  "flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-gentle/40 px-3.5 text-sm font-semibold text-gentle-lite transition-colors hover:bg-gentle/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const addSetButtonStyles =
  "flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-border-strong px-3.5 text-sm font-semibold text-accent transition-colors hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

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
  onSwap: (newExerciseName: string) => void;
  onSetComfort: (comfort: Comfort) => void;
};

export function ExerciseCard(props: ExerciseCardProps) {
  if (!props.workoutStarted) return <PlanningRow {...props} />;
  if (!props.isOpen) return <CollapsedRow {...props} />;
  return <ActiveCard {...props} />;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function tagLineFor(meta?: ExerciseMeta) {
  if (!meta) return "";
  const parts = [formatEquipment(meta.equipment)];
  if (meta.muscleGroup) parts.push(capitalize(meta.muscleGroup));
  return parts.join(" · ");
}

// Before the workout starts: a compact row with a remove button.
function PlanningRow({ entry, meta, onRemove, onShowDetail }: ExerciseCardProps) {
  const tagLine = tagLineFor(meta);
  return (
    <div id={`ex-${entry.id}`} className={collapsedRowStyles}>
      <ExerciseThumb image={meta?.image} size="sm" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-display text-sm font-semibold">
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
  const summary = doneCount === setCount ? `${totalReps} reps done` : "Up next";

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
          <span className="truncate font-display text-sm font-semibold">
            {entry.name}
          </span>
          <span className="mono-label text-label text-muted-foreground">
            {setCount} {setCount === 1 ? "set" : "sets"} · {summary}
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
        className="flex size-11 shrink-0 cursor-pointer items-center justify-center text-dim transition-colors hover:text-foreground"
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
  onSwap,
  onSetComfort,
}: ExerciseCardProps) {
  const [isSwapOpen, setIsSwapOpen] = useState(false);
  const tagLine = tagLineFor(meta);
  const repsColumnLabel = entry.kind === "dumbbell" ? "Reps each side" : "Reps";
  const weightColumnLabel =
    entry.kind === "bodyweight"
      ? `Added (${unit})`
      : entry.kind === "dumbbell"
        ? `Per hand (${unit})`
        : `Weight (${unit})`;
  const hasDoneSet = entry.sets.some((set) => set.done);
  const allSetsDone = entry.sets.length > 0 && entry.sets.every((set) => set.done);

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
          <span className="truncate font-display text-base font-semibold">
            {entry.name}
          </span>
          {tagLine && (
            <span className="mono-label text-label text-muted-foreground">
              {tagLine}
            </span>
          )}
        </button>
        {bestWeight !== undefined && (
          <span className="flex shrink-0 items-center gap-1.5 rounded-lg border border-gentle/40 bg-gentle/10 px-2 py-1">
            <Trophy weight="fill" className="size-3 text-gentle" />
            <span className="text-label font-medium text-gentle-lite">
              Best {round1(bestWeight)}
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
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center text-dim transition-colors hover:text-foreground"
        >
          <CaretDown weight="bold" className="size-5 rotate-180" />
        </button>
      </div>

      <FormPanel exerciseName={entry.name} />

      <ModeControl
        kind={entry.kind}
        bodyWeight={bodyWeight}
        unit={unit}
        onChange={onChangeKind}
      />

      {/* Column labels for the finished-set rows above the active set. */}
      {hasDoneSet ? (
        <div className="flex items-center gap-3 px-4 pb-1 pt-3">
          <span className={`${columnHeadStyles} w-7`}>Set</span>
          <span className={`${columnHeadStyles} flex-1 text-center`}>
            {repsColumnLabel}
          </span>
          <span className={`${columnHeadStyles} flex-1 text-center`}>
            {weightColumnLabel}
          </span>
          <span className={`${columnHeadStyles} w-11 text-right`}>Done</span>
        </div>
      ) : (
        <div className="h-3" />
      )}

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
            repsLabel={repsColumnLabel}
            weightLabel={weightColumnLabel}
            canRemove={entry.sets.length > 1}
            onChange={(patch) => onUpdateSet(set.id, patch)}
            onDone={() => onSetDone(set.id, true)}
            onRemove={() => onRemoveSet(set.id)}
          />
        ),
      )}

      {allSetsDone && <ComfortCheck value={entry.comfort} onChange={onSetComfort} />}

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-4 pt-1">
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${entry.name}`}
          title="Remove exercise"
          className="flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-dim transition-colors hover:bg-danger/10 hover:text-danger"
        >
          <Trash weight="bold" className="size-4" />
          Remove
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSwapOpen(true)}
            className={swapButtonStyles}
          >
            <ArrowsClockwise weight="bold" className="size-4" />
            Gentler move
          </button>
          <button type="button" onClick={onAddSet} className={addSetButtonStyles}>
            <Plus weight="bold" className="size-4" />
            Add set
          </button>
        </div>
      </div>

      <SwapSheet
        open={isSwapOpen}
        exerciseName={entry.name}
        onClose={() => setIsSwapOpen(false)}
        onPick={onSwap}
      />
    </div>
  );
}
