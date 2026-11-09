import { useEffect, useRef } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { Kind } from "@/lib/prs";
import { toEntries, type Entry } from "@/lib/workout-session";

type PrefillOptions = {
  editId: string | null;
  repeatId: string | null;
  templateId: string | null;
  kindByName: Map<string, Kind>;
  setName: (name: string) => void;
  setEntries: (entries: Entry[]) => void;
};

// Fill the form once from a saved source:
//   edit     -> an existing workout, every set already checked off
//   repeat   -> a past workout as a brand-new session (sets unchecked)
//   template -> a template as a brand-new session (0 target weight left blank)
export function useWorkoutPrefill({
  editId,
  repeatId,
  templateId,
  kindByName,
  setName,
  setEntries,
}: PrefillOptions) {
  const workoutId = editId ?? repeatId;
  const savedWorkout = useQuery(
    api.workouts.getById,
    workoutId ? { workoutId: workoutId as Id<"workouts"> } : "skip",
  );
  const template = useQuery(
    api.templates.getById,
    templateId ? { templateId: templateId as Id<"templates"> } : "skip",
  );
  const alreadyLoaded = useRef(false);

  useEffect(() => {
    if (alreadyLoaded.current) return;
    const source = workoutId ? savedWorkout : template;
    if (!source) return;
    setName(source.name);
    setEntries(
      toEntries(source.exercises, kindByName, {
        done: !!editId,
        blankZeroWeight: !workoutId,
      }),
    );
    alreadyLoaded.current = true;
    // kindByName is intentionally omitted: prefill runs once, on first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, workoutId, savedWorkout, template]);
}
