"use client";

import type { ReactNode } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { MUSCLE_FILTERS } from "@/lib/exercise-filters";

const searchInputStyles =
  "h-12 w-full rounded-full border border-border bg-background pl-10 pr-4 text-base text-foreground placeholder:text-dim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const chipRowStyles =
  "-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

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
        <div className={chipRowStyles} role="group" aria-label="Equipment">
          <FilterPill active={onlyMyEquipment} onClick={() => onOnlyMyEquipmentChange(true)}>
            My equipment
          </FilterPill>
          <FilterPill active={!onlyMyEquipment} onClick={() => onOnlyMyEquipmentChange(false)}>
            Show everything
          </FilterPill>
        </div>
      )}
    </div>
  );
}
