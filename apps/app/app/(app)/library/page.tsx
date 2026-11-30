"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { ExerciseDetailModal } from "@/components/exercise-detail-modal";
import { ExerciseFilterBar } from "@/components/exercise-filter-bar";
import { LibraryExerciseCard } from "@/components/library/library-exercise-card";
import { LoadMoreSentinel } from "@/components/load-more-sentinel";
import { EmptyState } from "@/components/ui/empty-state";
import { filterExercises } from "@/lib/exercise-filters";

// Render the list in pages so ~900 exercises don't all load images at once.
const PAGE_SIZE = 30;

const pageStyles = "container-page py-8";
const columnStyles = "mx-auto flex w-full max-w-3xl flex-col gap-5";
const gridStyles = "grid grid-cols-1 gap-3 sm:grid-cols-2";

// Browse every exercise with form photos and steps, filtered to the muscles
// you want to train and the equipment you own.
export default function LibraryPage() {
  const allExercises = useQuery(api.exercises.list, {});
  const me = useQuery(api.users.me, {});

  const [searchText, setSearchText] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<string | null>(null);
  const [onlyMyEquipment, setOnlyMyEquipment] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [detailId, setDetailId] = useState<Id<"exercises"> | null>(null);

  const ownedEquipment = me?.equipment ?? [];
  const hasEquipmentPreference = ownedEquipment.length > 0;
  const matchingExercises = filterExercises(allExercises ?? [], {
    searchText,
    muscleFilter,
    ownedEquipment: onlyMyEquipment ? ownedEquipment : [],
  });
  // Show beginner-friendly moves first.
  const sortedExercises = [...matchingExercises].sort((first, second) => {
    const firstIsBeginner = first.level === "beginner" ? 0 : 1;
    const secondIsBeginner = second.level === "beginner" ? 0 : 1;
    return firstIsBeginner - secondIsBeginner || first.name.localeCompare(second.name);
  });
  const visibleExercises = sortedExercises.slice(0, visibleCount);
  const hasMore = sortedExercises.length > visibleCount;

  const showNextPage = useCallback(() => {
    setVisibleCount((count) => count + PAGE_SIZE);
  }, []);

  // Any filter change starts the list from the top again.
  function resetPaging() {
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div className={pageStyles}>
      <div className={columnStyles}>
        <header>
          <h1 className="font-display text-4xl font-bold">Exercise library</h1>
          <p className="mt-1 text-base text-muted-foreground">
            Tap any move to see how it&apos;s done.
          </p>
        </header>

        <ExerciseFilterBar
          searchText={searchText}
          onSearchTextChange={(text) => {
            setSearchText(text);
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

        {!hasEquipmentPreference && me && (
          <p className="rounded-card bg-surface-3 p-4 text-sm text-muted-foreground">
            Tip: pick the equipment you own in{" "}
            <Link href="/settings" className="font-semibold text-accent underline-offset-2 hover:underline">
              Settings
            </Link>{" "}
            and the library will only show moves you can do at home.
          </p>
        )}

        {allExercises === undefined && <LibrarySkeleton />}

        {allExercises !== undefined && sortedExercises.length === 0 && (
          <EmptyState
            title="No moves match"
            description="Try removing a filter or searching for something else."
          />
        )}

        {visibleExercises.length > 0 && (
          <>
            <p className="text-sm text-muted-foreground">
              {sortedExercises.length} exercises
            </p>
            <ul className={gridStyles}>
              {visibleExercises.map((exercise) => (
                <li key={exercise._id}>
                  <LibraryExerciseCard
                    exercise={exercise}
                    onOpen={() => setDetailId(exercise._id)}
                  />
                </li>
              ))}
            </ul>
          </>
        )}

        {hasMore && (
          <LoadMoreSentinel onLoadMore={showNextPage} loadedCount={visibleCount} />
        )}
      </div>

      <ExerciseDetailModal exerciseId={detailId} onClose={() => setDetailId(null)} />
    </div>
  );
}

function LibrarySkeleton() {
  return (
    <ul className={`${gridStyles} animate-pulse`} aria-label="Loading exercises">
      {Array.from({ length: 6 }).map((_, index) => (
        <li key={index} className="h-24 rounded-card border border-border bg-card" />
      ))}
    </ul>
  );
}
