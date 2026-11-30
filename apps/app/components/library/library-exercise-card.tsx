import { CaretRight } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { ExerciseThumb } from "@/components/workout/exercise-thumb";
import { formatEquipment, formatLevel } from "@/lib/exercise-filters";

type LibraryExercise = {
  name: string;
  image?: string;
  equipment?: string | null;
  level?: string | null;
  muscleGroup?: string | null;
};

const cardStyles =
  "flex w-full cursor-pointer items-center gap-3 rounded-card border border-border bg-card p-3 text-left transition-colors hover:border-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

// Beginner moves get the emerald badge; harder ones get a calmer neutral one.
function levelTone(level: string | null | undefined) {
  return level === "beginner" ? "accent" : "neutral";
}

// One exercise in the Library grid: thumbnail, name, difficulty + equipment.
export function LibraryExerciseCard({
  exercise,
  onOpen,
}: {
  exercise: LibraryExercise;
  onOpen: () => void;
}) {
  const levelLabel = formatLevel(exercise.level);

  return (
    <button type="button" onClick={onOpen} className={cardStyles}>
      <ExerciseThumb image={exercise.image} size="lg" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{exercise.name}</span>
        <span className="mt-1.5 flex flex-wrap gap-1.5">
          {levelLabel && <Badge tone={levelTone(exercise.level)}>{levelLabel}</Badge>}
          <Badge>{formatEquipment(exercise.equipment)}</Badge>
        </span>
      </span>
      <CaretRight className="size-5 shrink-0 text-dim" />
    </button>
  );
}
