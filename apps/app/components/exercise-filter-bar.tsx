"use client";

import type { ReactNode } from "react";
import { House, SquaresFour, MagnifyingGlass } from "@phosphor-icons/react";
import { MUSCLE_FILTERS } from "@/lib/exercise-filters";
import { LIMITS } from "@/convex/limits";

const searchInputStyles =
  "h-12 w-full rounded-full border border-border bg-background pl-10 pr-4 text-base text-foreground placeholder:text-dim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const chipRowStyles =
  "-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

// The equipment toggle is a quiet secondary setting, so it uses a small
// segmented control instead of the bold muscle chips.
const segmentGroupStyles =
  "inline-flex self-start rounded-full border border-border bg-surface-3/40 p-0.5";
const segmentBaseStyles =
  "flex h-10 min-w-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const segmentActiveStyles = "bg-card text-foreground shadow-sm";
const segmentInactiveStyles = "text-dim hover:text-muted-foreground";
const segmentIconStyles = "size-3.5 opacity-70";

function EquipmentSegment({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const stateStyles = active ? segmentActiveStyles : segmentInactiveStyles;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${segmentBaseStyles} ${stateStyles}`}
    >
      {children}
    </button>
  );
}

export function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-11 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        active
          ? "border-accent bg-accent text-accent-foreground"
          : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

// Search + muscle chips + "only my equipment" toggle. Used by the Library tab
// and the exercise picker so both filter the same way.
export function ExerciseFilterBar({
  searchText,
  onSearchTextChange,
  muscleFilter,
  onMuscleFilterChange,
  hasEquipmentPreference,
  onlyMyEquipment,
  onOnlyMyEquipmentChange,
  autoFocus = false,
}: {
  searchText: string;
  onSearchTextChange: (text: string) => void;
  muscleFilter: string | null;
  onMuscleFilterChange: (muscle: string | null) => void;
  hasEquipmentPreference: boolean;
  onlyMyEquipment: boolean;
  onOnlyMyEquipmentChange: (onlyMine: boolean) => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      <label className="relative block">
        <span className="sr-only">Search exercises</span>
        <MagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={searchText}
          onChange={(event) => onSearchTextChange(event.target.value)}
          placeholder="Search exercises"
          maxLength={LIMITS.nameLength}
          autoFocus={autoFocus}
          className={searchInputStyles}
        />
      </label>

      <div className={chipRowStyles} role="group" aria-label="Muscle">
        <FilterPill active={muscleFilter === null} onClick={() => onMuscleFilterChange(null)}>
          All muscles
        </FilterPill>
        {MUSCLE_FILTERS.map((muscle) => (
          <FilterPill
            key={muscle.value}
            active={muscleFilter === muscle.value}
            onClick={() =>
              onMuscleFilterChange(muscleFilter === muscle.value ? null : muscle.value)
            }
          >
            {muscle.label}
          </FilterPill>
        ))}
      </div>

      {hasEquipmentPreference && (
        <div className={segmentGroupStyles} role="group" aria-label="Equipment">
          <EquipmentSegment active={onlyMyEquipment} onClick={() => onOnlyMyEquipmentChange(true)}>
            <House className={segmentIconStyles} />
            My equipment
          </EquipmentSegment>
          <EquipmentSegment active={!onlyMyEquipment} onClick={() => onOnlyMyEquipmentChange(false)}>
            <SquaresFour className={segmentIconStyles} />
            Everything
          </EquipmentSegment>
        </div>
      )}
    </div>
  );
}
