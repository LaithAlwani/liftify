"use client";

import { useQuery } from "convex/react";
import { ArrowsClockwise } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/spinner";
import { ExerciseThumb } from "@/components/workout/exercise-thumb";
import { formatEquipment } from "@/lib/exercise-filters";

const optionStyles =
  "flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-card border border-border bg-surface-3 p-3 text-left transition-colors hover:border-gentle/60 hover:bg-gentle/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

// Bottom sheet listing easier alternatives for the current exercise. Picking
// one replaces the exercise but keeps the sets already planned.
export function SwapSheet({
  open,
  exerciseName,
  onClose,
  onPick,
}: {
  open: boolean;
  exerciseName: string;
  onClose: () => void;
  onPick: (newExerciseName: string) => void;
}) {
  const suggestions = useQuery(
    api.swaps.suggest,
    open ? { exerciseName } : "skip",
  );

  function handlePick(newExerciseName: string) {
    onPick(newExerciseName);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Try a gentler move">
      <p className="mb-4 text-sm text-muted-foreground">
        These work the same muscles but are easier on your body. Your sets stay
        the same.
      </p>

      {suggestions === undefined && (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      )}

      {suggestions?.length === 0 && (
        <p className="rounded-card bg-surface-3 p-4 text-sm text-muted-foreground">
          No gentler option found for this one. Try lighter weight or fewer
          reps instead.
        </p>
      )}

      {suggestions && suggestions.length > 0 && (
        <ul className="flex flex-col gap-2">
          {suggestions.map((suggestion) => (
            <li key={suggestion._id}>
              <button
                type="button"
                onClick={() => handlePick(suggestion.name)}
                className={optionStyles}
              >
                <ExerciseThumb image={suggestion.image} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {suggestion.name}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {formatEquipment(suggestion.equipment)}
                  </span>
                </span>
                <ArrowsClockwise className="size-5 shrink-0 text-gentle" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
