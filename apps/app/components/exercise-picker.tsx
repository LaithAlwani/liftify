"use client";

import { useCallback, useRef, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { X, Plus, Barbell, Info, Check } from "@phosphor-icons/react";
import { ExerciseDetailModal } from "@/components/exercise-detail-modal";
import { ExerciseFilterBar } from "@/components/exercise-filter-bar";
import { LoadMoreSentinel } from "@/components/load-more-sentinel";
import { filterExercises, formatEquipment } from "@/lib/exercise-filters";

// The steel diagonal-hatch tile shown when an exercise has no image.
const tileGradientStyle = {
  background: "repeating-linear-gradient(45deg,#243045 0 6px,#1e293b 6px 12px)",
};

// Render the list in pages so opening the picker doesn't load ~900 rows at once.
const PAGE_SIZE = 30;

// Full-height sheet on phones, a centered card on larger screens.
const overlayStyles =
  "fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4";
const sheetStyles =
  "flex h-dvh w-full max-w-md flex-col border-border bg-card pt-[env(safe-area-inset-top)] shadow-xl sm:h-auto sm:max-h-[85vh] sm:rounded-card sm:border sm:pt-0";

// The library exercise picker: search + muscle/equipment filters + a scrollable
// list, plus an "add as custom" affordance for names not in the library. Shared
// by the workout log screen and the template editor.
export function ExercisePicker({
  open,
  onClose,
  onPick,
  addedNames,
  addLabel = "Add to workout",
}: {
  open: boolean;
  onClose: () => void;
  onPick: (exerciseName: string) => void;
  // Names already in the current workout/template — drives the ✓ vs + affordance.
  addedNames: Set<string>;
  addLabel?: string;
}) {
  const allExercises = useQuery(api.exercises.list, {});
  const me = useQuery(api.users.me, {});
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<string | null>(null);
  // Default to the user's own equipment (set in Settings) when they have any.
  const [onlyMyEquipment, setOnlyMyEquipment] = useState(true);
  const [detailId, setDetailId] = useState<Id<"exercises"> | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const listScrollRef = useRef<HTMLDivElement>(null);

  const ownedEquipment = me?.equipment ?? [];
  const hasEquipmentPreference = ownedEquipment.length > 0;
  const matchingExercises = filterExercises(allExercises ?? [], {
    searchText: search,
    muscleFilter,
    ownedEquipment: onlyMyEquipment ? ownedEquipment : [],
  });
  const visibleExercises = matchingExercises.slice(0, visibleCount);
  const hasMore = matchingExercises.length > visibleCount;

  const showNextPage = useCallback(() => {
    setVisibleCount((count) => count + PAGE_SIZE);
  }, []);

  // Any filter change starts the list from the top again.
  function resetPaging() {
    setVisibleCount(PAGE_SIZE);
    listScrollRef.current?.scrollTo({ top: 0 });
  }

  const customName = search.trim();
  const showAddCustom =
    customName.length > 0 &&
    allExercises !== undefined &&
    !allExercises.some((e) => e.name.toLowerCase() === customName.toLowerCase());

  // Reset transient state whenever the sheet closes.
  function close() {
    setSearch("");
    setDetailId(null);
    setVisibleCount(PAGE_SIZE);
    onClose();
  }
  // Add an exercise, then close the picker (matches the log-screen flow).
  function handlePick(exerciseName: string) {
    onPick(exerciseName);
    close();
  }

  if (!open) return null;

  return (
    <>
      <div
        className={overlayStyles}
        onClick={close}
        role="dialog"
        aria-modal="true"
      >
        <div
          className={sheetStyles}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2 border-b border-border p-4">
            <h2 className="font-display text-lg font-bold">Add exercise</h2>
            <button
              onClick={close}
              aria-label="Close"
              className="flex size-11 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="flex flex-col gap-3 p-4 pb-3">
            <ExerciseFilterBar
              searchText={search}
              onSearchTextChange={(text) => {
                setSearch(text);
                resetPaging();
              }}
              muscleFilter={muscleFilter}
              onMuscleFilterChange={(muscle) => {
                setMuscleFilter(muscle);
                resetPaging();
              }}
              hasEquipmentPreference={hasEquipmentPreference}
              onlyMyEquipment={onlyMyEquipment}
              onOnlyMyEquipmentChange={(onlyMine) => {
                setOnlyMyEquipment(onlyMine);
                resetPaging();
              }}
            />
          </div>

          <div ref={listScrollRef} className="flex-1 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {showAddCustom && (
              <button
                onClick={() => handlePick(customName)}
                className="mb-1.5 flex w-full items-center gap-2 rounded-xl border border-dashed border-border px-4 py-3 text-left text-sm font-medium transition-colors hover:border-accent-strong/40"
              >
                <Plus className="size-4 text-accent-strong" />
                Add &ldquo;{customName}&rdquo; as a custom exercise
              </button>
            )}

            {allExercises === undefined ? (
              <ul className="flex flex-col gap-1.5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <li
                    key={i}
                    className="h-12 animate-pulse rounded-xl border border-border bg-muted"
                  />
                ))}
              </ul>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {visibleExercises.map((ex) => {
                  const isAdded = addedNames.has(ex.name);
                  return (
                    <li
                      key={ex._id}
                      className="flex items-center gap-1 rounded-xl border border-border pr-2 transition-colors hover:border-accent-strong/40"
                    >
                      <button
                        type="button"
                        onClick={() => handlePick(ex.name)}
                        className="flex min-w-0 flex-1 items-center gap-3 p-2 text-left"
                      >
                        {ex.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={ex.image}
                            alt=""
                            loading="lazy"
                            className="size-12 shrink-0 rounded-lg bg-white object-cover"
                          />
                        ) : (
                          <span
                            style={tileGradientStyle}
                            className="flex size-12 shrink-0 items-center justify-center rounded-lg text-dim"
                          >
                            <Barbell className="size-5" />
                          </span>
                        )}
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate font-display font-semibold">
                            {ex.name}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {formatEquipment(ex.equipment)}
                            {ex.level === "beginner" ? " · Beginner" : ""}
                          </span>
                        </span>
                      </button>
                      {ex.hasDetail && (
                        <button
                          type="button"
                          onClick={() => setDetailId(ex._id)}
                          aria-label={`How to do ${ex.name}`}
                          title="How-to & instructions"
                          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-accent-strong"
                        >
                          <Info className="size-5" />
                        </button>
                      )}
                      {isAdded ? (
                        <Check
                          weight="bold"
                          className="size-4 shrink-0 text-accent-strong"
                        />
                      ) : (
                        <Plus className="size-4 shrink-0 text-muted-foreground" />
                      )}
                    </li>
                  );
                })}
                {matchingExercises.length === 0 && (
                  <p className="px-1 text-sm text-muted-foreground">
                    No moves match. Try removing a filter, or type a name to
                    add your own.
                  </p>
                )}
              </ul>
            )}

            {hasMore && (
              <LoadMoreSentinel
                onLoadMore={showNextPage}
                loadedCount={visibleCount}
                scrollContainerRef={listScrollRef}
              />
            )}
          </div>
        </div>
      </div>

      {/* How-to for an exercise in the list — adds it and closes the picker. */}
      <ExerciseDetailModal
        exerciseId={detailId}
        onClose={() => setDetailId(null)}
        onAdd={handlePick}
        addLabel={addLabel}
      />
    </>
  );
}
