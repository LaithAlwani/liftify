// Shared exercise filtering for the Library tab and the exercise picker.
// Equipment values match the Free Exercise DB's `equipment` field.

export type EquipmentOption = { value: string; label: string };

// What a beginner might own at home. Edit labels freely; `value` must match the
// Free Exercise DB. "body only" (bodyweight) is always allowed.
export const HOME_EQUIPMENT_OPTIONS: EquipmentOption[] = [
  { value: "body only", label: "Bodyweight" },
  { value: "dumbbell", label: "Dumbbells" },
  { value: "bands", label: "Resistance bands" },
  { value: "kettlebells", label: "Kettlebells" },
  { value: "exercise ball", label: "Exercise ball" },
  { value: "medicine ball", label: "Medicine ball" },
  { value: "foam roll", label: "Foam roller" },
];

// Gym-only equipment, shown in Settings so gym-goers can opt in.
export const GYM_EQUIPMENT_OPTIONS: EquipmentOption[] = [
  { value: "barbell", label: "Barbell" },
  { value: "e-z curl bar", label: "EZ curl bar" },
  { value: "cable", label: "Cable machine" },
  { value: "machine", label: "Gym machines" },
];

const ALL_EQUIPMENT_OPTIONS = [...HOME_EQUIPMENT_OPTIONS, ...GYM_EQUIPMENT_OPTIONS];

export type MuscleFilter = {
  value: string;
  label: string;
  // Stored muscle groups this chip covers (see scripts/seed-exercises.mjs GROUP).
  groups: string[];
};

export const MUSCLE_FILTERS: MuscleFilter[] = [
  { value: "chest", label: "Chest", groups: ["chest"] },
  { value: "back", label: "Back", groups: ["back"] },
  { value: "shoulders", label: "Shoulders", groups: ["shoulders"] },
  { value: "arms", label: "Arms", groups: ["arms", "biceps", "triceps"] },
  {
    value: "legs",
    label: "Legs & glutes",
    groups: ["quads", "hamstrings", "glutes", "calves"],
  },
  { value: "core", label: "Core", groups: ["core", "abs"] },
];

export const SENSITIVE_AREA_OPTIONS = [
  { value: "lower_back", label: "Lower back" },
  { value: "shoulders", label: "Shoulders" },
  { value: "knees", label: "Knees" },
];

export function formatEquipment(equipment: string | null | undefined) {
  if (!equipment) return "No equipment";
  const match = ALL_EQUIPMENT_OPTIONS.find((option) => option.value === equipment);
  if (match) return match.label;
  if (equipment === "bodyweight") return "Bodyweight";
  if (equipment === "other") return "Other";
  return equipment.charAt(0).toUpperCase() + equipment.slice(1);
}

export function formatLevel(level: string | null | undefined) {
  if (level === "beginner") return "Beginner";
  if (level === "intermediate") return "Intermediate";
  if (level === "expert") return "Advanced";
  return null;
}

type FilterableExercise = {
  name: string;
  muscleGroup?: string | null;
  equipment?: string | null;
};

export type ExerciseFilterOptions = {
  searchText?: string;
  muscleFilter?: string | null;
  // Empty or undefined = show every piece of equipment.
  ownedEquipment?: string[];
};

// No equipment listed, or the old "bodyweight" seed value, means anyone can do it.
function isAvailable(equipment: string | null | undefined, owned: Set<string>) {
  if (!equipment || equipment === "body only" || equipment === "bodyweight") {
    return true;
  }
  return owned.has(equipment);
}

export function filterExercises<ExerciseType extends FilterableExercise>(
  exercises: ExerciseType[],
  { searchText, muscleFilter, ownedEquipment }: ExerciseFilterOptions,
) {
  const searchTerm = searchText?.trim().toLowerCase() ?? "";
  const selectedMuscle = MUSCLE_FILTERS.find((filter) => filter.value === muscleFilter);
  const owned = new Set(ownedEquipment ?? []);
  const shouldFilterEquipment = owned.size > 0;

  return exercises.filter((exercise) => {
    const matchesSearch =
      searchTerm === "" || exercise.name.toLowerCase().includes(searchTerm);
    const matchesMuscle =
      !selectedMuscle ||
      (exercise.muscleGroup !== null &&
        exercise.muscleGroup !== undefined &&
        selectedMuscle.groups.includes(exercise.muscleGroup));
    const matchesEquipment =
      !shouldFilterEquipment || isAvailable(exercise.equipment, owned);
    return matchesSearch && matchesMuscle && matchesEquipment;
  });
}
