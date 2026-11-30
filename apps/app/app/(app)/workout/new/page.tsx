"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Plus } from "@phosphor-icons/react";
import { PlateCalculator } from "@/components/plate-calculator";
import { ExercisePicker } from "@/components/exercise-picker";
import { ExerciseDetailModal } from "@/components/exercise-detail-modal";
import { Celebration } from "@/components/pr-celebration";
import { useRest } from "@/components/rest-timer";
import {
  CompletionScreen,
  type CompletionStats,
} from "@/components/workout/completion-screen";
import {
  ExerciseCard,
  type ExerciseMeta,
} from "@/components/workout/exercise-card";
import { SessionActions } from "@/components/workout/session-actions";
import { SessionHeader } from "@/components/workout/session-header";
import { SessionRail } from "@/components/workout/session-rail";
import { useExerciseBests } from "@/components/workout/use-exercise-bests";
import { useSessionTimer } from "@/components/workout/use-session-timer";
import { useWorkoutPrefill } from "@/components/workout/use-workout-prefill";
import {
  ConfirmSaveModal,
  DiscardModal,
  FinishSetModal,
} from "@/components/workout/workout-modals";
import { kindByLibrary, type Kind, type PR } from "@/lib/prs";
import {
  DRAFT_KEY,
  REST_DEFAULT,
  canFinishSet,
  clearSessionStorage,
  computeSessionStats,
  round1,
  toNum,
  uid,
  type Comfort,
  type Entry,
  type SetRow,
} from "@/lib/workout-session";

const dashedAddStyles =
  "flex w-full items-center justify-center gap-2 rounded-field border-[1.5px] border-dashed " +
  "border-border-strong px-4 py-4 text-accent transition-colors hover:border-accent hover:bg-accent/5";

export default function Page() {
  return (
    <Suspense fallback={<div className="container-page py-8" />}>
      <LogWorkout />
    </Suspense>
  );
}

function LogWorkout() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const repeatId = searchParams.get("repeat");
  const templateId = searchParams.get("template");
  const isEditing = !!editId;
  const startsFresh = !isEditing && !repeatId && !templateId;

  const me = useQuery(api.users.me, {});
  const allExercises = useQuery(api.exercises.list, {});
  const latestBodyWeight = useQuery(api.bodyEntries.latestWeight, {});
  const history = useQuery(api.workouts.listForUser, { limit: 100 });
  const createWorkout = useMutation(api.workouts.create);
  const updateWorkout = useMutation(api.workouts.update);
  const rest = useRest();

  const [name, setName] = useState("Workout");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [scrollTarget, setScrollTarget] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [plateOpen, setPlateOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [finishPromptOpen, setFinishPromptOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [detailId, setDetailId] = useState<Id<"exercises"> | null>(null);
  // The PRs a just-completed set beat: drives the per-set celebration overlay.
  const [celebratePrs, setCelebratePrs] = useState<PR[] | null>(null);
  // Finishing a new workout drops into an in-page completion screen. Holds the
  // new workout id, or "done" if the create somehow returned no id.
  const [completed, setCompleted] = useState<Id<"workouts"> | null | "done">(
    null,
  );
  // Session stats frozen at save time so the summary doesn't drift.
  const [completedStats, setCompletedStats] = useState<CompletionStats | null>(
    null,
  );

  const unit = me?.units ?? "lb";
  // One +/- tap. Small steps suit light home dumbbells (2.5 lb / 1 kg jumps).
  const weightStep = unit === "kg" ? 1 : 2.5;
  // The plate calculator only matters for barbell lifters.
  const ownsBarbell = me?.equipment?.includes("barbell") ?? false;
  const openPlateCalculator = ownsBarbell ? () => setPlateOpen(true) : undefined;
  const bodyWeight = latestBodyWeight ?? me?.bodyWeight ?? 0;
  const kindByName = useMemo(
    () => kindByLibrary(allExercises ?? []),
    [allExercises],
  );

  const clock = useSessionTimer(startsFresh);
  const { bestByExercise, findNewPrs } = useExerciseBests(
    history,
    kindByName,
    bodyWeight,
  );
  useWorkoutPrefill({
    editId,
    repeatId,
    templateId,
    kindByName,
    setName,
    setEntries,
  });

  // Look up an exercise's thumbnail / detail / tags by name, for the cards.
  const exerciseByName = useMemo(() => {
    const lookup = new Map<string, ExerciseMeta>();
    for (const exercise of allExercises ?? []) {
      lookup.set(exercise.name.toLowerCase(), {
        id: exercise._id,
        image: exercise.image,
        hasDetail: exercise.hasDetail,
        muscleGroup: exercise.muscleGroup ?? undefined,
        equipment: exercise.equipment ?? undefined,
      });
    }
    return lookup;
  }, [allExercises]);

  // Keep the in-progress NEW workout so leaving and returning doesn't lose it.
  // (Edit / repeat / template load from a saved source instead.)
  const draftLoaded = useRef(false);
  useEffect(() => {
    if (!startsFresh) {
      draftLoaded.current = true;
      return;
    }
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { name?: string; entries?: Entry[] };
        if (draft.name) setName(draft.name);
        if (Array.isArray(draft.entries)) setEntries(draft.entries);
      }
    } catch {
      /* ignore corrupt draft */
    }
    draftLoaded.current = true;
  }, [startsFresh]);
  useEffect(() => {
    if (!draftLoaded.current || isEditing) return;
    try {
      if (entries.length === 0) localStorage.removeItem(DRAFT_KEY);
      else localStorage.setItem(DRAFT_KEY, JSON.stringify({ name, entries }));
    } catch {
      /* storage full / unavailable */
    }
  }, [name, entries, isEditing]);

  // Scroll to (and focus) the exercise that was just added.
  useEffect(() => {
    if (!scrollTarget) return;
    const card = document.getElementById(`ex-${scrollTarget}`);
    if (card) {
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      card.querySelector("input")?.focus({ preventScroll: true });
    }
    setScrollTarget(null);
  }, [scrollTarget]);

  // ---- editing the entries ----

  function updateEntry(entryId: string, change: (entry: Entry) => Entry) {
    setEntries((previous) =>
      previous.map((entry) => (entry.id === entryId ? change(entry) : entry)),
    );
  }

  function startWorkout() {
    // Can't start an empty session: nudge the user to add an exercise first.
    if (entries.length === 0) {
      setError("Add at least one exercise before you start the workout.");
      return;
    }
    setError(null);
    clock.start();
    // Open the first exercise's sets and scroll to it.
    setExpanded(new Set([entries[0].id]));
    setScrollTarget(entries[0].id);
  }

  function addExercise(exerciseName: string) {
    setError(null);
    const existing = entries.find(
      (entry) => entry.name.toLowerCase() === exerciseName.toLowerCase(),
    );
    if (existing) {
      if (clock.started) setExpanded(new Set([existing.id]));
      setScrollTarget(existing.id);
      return;
    }
    const entryId = uid();
    // Pre-fill the first set's weight with your best for this exercise, if known.
    const best = bestByExercise.get(exerciseName.toLowerCase());
    const weight = best !== undefined ? String(round1(best)) : "";
    const newEntry: Entry = {
      id: entryId,
      name: exerciseName,
      kind: kindByName.get(exerciseName.toLowerCase()),
      sets: [{ id: uid(), reps: "", weight, done: false }],
    };
    setEntries((previous) => [...previous, newEntry]);
    // Before the workout starts, cards stay collapsed (planning only).
    if (clock.started) setExpanded(new Set([entryId]));
    setScrollTarget(entryId);
  }

  function toggleExpanded(entryId: string) {
    if (!clock.started) return; // can't open sets until the workout is started
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(entryId)) next.delete(entryId);
      else next.add(entryId);
      return next;
    });
  }

  function removeExercise(entryId: string) {
    setEntries((previous) => previous.filter((entry) => entry.id !== entryId));
  }

  // "Gentler move": swap the exercise but keep the planned sets.
  function swapExercise(entryId: string, newExerciseName: string) {
    updateEntry(entryId, (entry) => ({
      ...entry,
      name: newExerciseName,
      kind: kindByName.get(newExerciseName.toLowerCase()),
      comfort: undefined,
    }));
  }

  function setComfort(entryId: string, comfort: Comfort) {
    updateEntry(entryId, (entry) => ({ ...entry, comfort }));
    // "Skip" means move on: fold this exercise away.
    if (comfort === "skip") {
      setExpanded((previous) => {
        const next = new Set(previous);
        next.delete(entryId);
        return next;
      });
    }
  }

  function changeKind(entryId: string, kind: Kind | undefined) {
    updateEntry(entryId, (entry) => ({ ...entry, kind }));
  }

  function addSet(entryId: string) {
    updateEntry(entryId, (entry) => {
      const lastSet = entry.sets[entry.sets.length - 1];
      const newSet: SetRow = {
        id: uid(),
        reps: lastSet?.reps ?? "",
        weight: lastSet?.weight ?? "",
        done: false,
      };
      return { ...entry, sets: [...entry.sets, newSet] };
    });
  }

  function updateSet(entryId: string, setId: string, patch: Partial<SetRow>) {
    updateEntry(entryId, (entry) => ({
      ...entry,
      sets: entry.sets.map((set) =>
        set.id === setId ? { ...set, ...patch } : set,
      ),
    }));
  }

  function removeSet(entryId: string, setId: string) {
    setEntries((previous) =>
      previous.flatMap((entry) => {
        if (entry.id !== entryId) return [entry];
        const sets = entry.sets.filter((set) => set.id !== setId);
        return sets.length === 0 ? [] : [{ ...entry, sets }];
      }),
    );
  }

  // Mark a set complete/incomplete; completing one kicks off the rest timer.
  function setSetDone(entryId: string, setId: string, done: boolean) {
    if (done) {
      const entry = entries.find((candidate) => candidate.id === entryId);
      const set = entry?.sets.find((candidate) => candidate.id === setId);
      if (!entry || !set || !canFinishSet(set)) return;
      // Editing an old workout shouldn't re-celebrate historical lifts.
      if (!isEditing) {
        const newPrs = findNewPrs(entry, set);
        if (newPrs.length > 0) setCelebratePrs(newPrs);
      }
    }
    updateSet(entryId, setId, { done });
    if (done) rest.start(me?.restSeconds ?? REST_DEFAULT);
  }

  // ---- finishing ----

  function discard() {
    clearSessionStorage();
    router.push("/");
  }

  function requestFinish() {
    setError(null);
    if (entries.length === 0) {
      setError("Add at least one exercise.");
      return;
    }
    // Don't let an in-progress set slip into history unfinished.
    if (entries.some((entry) => entry.sets.some((set) => !set.done))) {
      setFinishPromptOpen(true);
      return;
    }
    setConfirmOpen(true);
  }

  // Mark every still-open set complete (those with reps), then move on to the
  // finish-workout confirmation.
  function finishPendingSets() {
    setEntries((previous) =>
      previous.map((entry) => ({
        ...entry,
        sets: entry.sets.map((set) =>
          set.done || !canFinishSet(set) ? set : { ...set, done: true },
        ),
      })),
    );
    setFinishPromptOpen(false);
    setConfirmOpen(true);
  }

  async function save() {
    setSaving(true);
    setError(null);
    const exercises = entries.map((entry) => ({
      name: entry.name,
      ...(entry.kind ? { kind: entry.kind } : {}),
      ...(entry.comfort ? { comfort: entry.comfort } : {}),
      sets: entry.sets.map((set) => ({
        reps: toNum(set.reps),
        weight: toNum(set.weight),
      })),
    }));
    const durationSec = clock.elapsedSec ?? undefined;
    try {
      if (isEditing && editId) {
        await updateWorkout({
          workoutId: editId as Id<"workouts">,
          name,
          exercises,
        });
        clearSessionStorage();
        router.push("/");
      } else {
        const newId = await createWorkout({ name, durationSec, exercises });
        clearSessionStorage();
        setCompletedStats({
          exercises: entries.length,
          sets: entries.reduce((total, entry) => total + entry.sets.length, 0),
          durationSec,
        });
        setConfirmOpen(false);
        setCompleted(newId ?? "done");
      }
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not save workout.",
      );
      setSaving(false);
    }
  }

  // ---- derived display values ----

  const pendingEntries = entries.filter((entry) =>
    entry.sets.some((set) => !set.done),
  );
  const pendingNames = pendingEntries.map((entry) => entry.name);
  const pendingNeedsData = pendingEntries.some((entry) =>
    entry.sets.some((set) => !set.done && !canFinishSet(set)),
  );

  const { setsDone, volume, newPrCount } = computeSessionStats(
    entries,
    bodyWeight,
    bestByExercise,
  );
  const exerciseCount = entries.length;
  const displayName = name.trim() || "Workout";
  const sessionSubline = `${exerciseCount} ${
    exerciseCount === 1 ? "exercise" : "exercises"
  } · ${setsDone} ${setsDone === 1 ? "set" : "sets"} done`;
  const addedNames = new Set(entries.map((entry) => entry.name));
  const toggleClock = clock.paused ? clock.resume : clock.pause;

  if (completed) {
    const stats = completedStats ?? {
      exercises: exerciseCount,
      sets: setsDone,
      durationSec: clock.elapsedSec ?? undefined,
    };
    return (
      <CompletionScreen
        workoutName={displayName}
        stats={stats}
        onDone={() => router.push("/")}
      />
    );
  }

  const actionProps = {
    isEditing,
    workoutStarted: clock.started,
    saving,
    hasExercises: entries.length > 0,
    onStart: startWorkout,
    onFinish: requestFinish,
    onDiscard: () => setDiscardOpen(true),
  };

  return (
    <div className="flex min-h-full flex-col md:flex-row">
      <div className="flex flex-1 flex-col px-5 py-6 sm:px-8 md:border-r md:border-border">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <SessionHeader
            name={name}
            onNameChange={setName}
            subline={sessionSubline}
            elapsedSec={clock.elapsedSec}
            running={clock.running}
            paused={clock.paused}
            onBack={() => router.push("/")}
            onToggleClock={toggleClock}
            onOpenPlateCalculator={openPlateCalculator}
          />

          <PlateCalculator
            open={plateOpen}
            unit={unit}
            onClose={() => setPlateOpen(false)}
          />

          {entries.length > 0 && (
            <section className="flex flex-col gap-3">
              {entries.map((entry) => {
                const key = entry.name.toLowerCase();
                return (
                  <ExerciseCard
                    key={entry.id}
                    entry={entry}
                    meta={exerciseByName.get(key)}
                    bestWeight={bestByExercise.get(key)}
                    workoutStarted={clock.started}
                    isOpen={expanded.has(entry.id)}
                    unit={unit}
                    bodyWeight={bodyWeight}
                    weightStep={weightStep}
                    onToggle={() => toggleExpanded(entry.id)}
                    onRemove={() => removeExercise(entry.id)}
                    onShowDetail={setDetailId}
                    onChangeKind={(kind) => changeKind(entry.id, kind)}
                    onAddSet={() => addSet(entry.id)}
                    onSetDone={(setId, done) =>
                      setSetDone(entry.id, setId, done)
                    }
                    onUpdateSet={(setId, patch) =>
                      updateSet(entry.id, setId, patch)
                    }
                    onRemoveSet={(setId) => removeSet(entry.id, setId)}
                    onSwap={(newExerciseName) =>
                      swapExercise(entry.id, newExerciseName)
                    }
                    onSetComfort={(comfort) => setComfort(entry.id, comfort)}
                  />
                );
              })}
            </section>
          )}

          {error && <p className="text-sm text-danger">{error}</p>}

          <button onClick={() => setPickerOpen(true)} className={dashedAddStyles}>
            <Plus weight="bold" className="size-4" />
            <span className="text-base font-semibold">Add exercise</span>
          </button>

          {/* Mobile action bar (desktop uses the session rail) */}
          <div className="mt-2 flex flex-col gap-3 md:hidden">
            <SessionActions variant="mobile" {...actionProps} />
          </div>
        </div>
      </div>

      <SessionRail
        workoutStarted={clock.started}
        running={clock.running}
        paused={clock.paused}
        elapsedSec={clock.elapsedSec}
        volume={volume}
        setsDone={setsDone}
        newPrCount={newPrCount}
        onToggleClock={toggleClock}
        onOpenPlateCalculator={openPlateCalculator}
      >
        <SessionActions variant="rail" {...actionProps} />
      </SessionRail>

      <ExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={addExercise}
        addedNames={addedNames}
        addLabel="Add to workout"
      />

      {/* How-to opened from an exercise card (not the picker). */}
      <ExerciseDetailModal
        exerciseId={detailId}
        onClose={() => setDetailId(null)}
        onAdd={addExercise}
        addLabel="Add to workout"
      />

      {/* Pops the instant a completed set beats a record. */}
      {celebratePrs && (
        <Celebration
          unit={unit}
          prs={celebratePrs}
          onDismiss={() => setCelebratePrs(null)}
        />
      )}

      <FinishSetModal
        open={finishPromptOpen}
        exerciseNames={pendingNames}
        needsData={pendingNeedsData}
        onClose={() => setFinishPromptOpen(false)}
        onFinishSets={finishPendingSets}
      />
      <DiscardModal
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        onDiscard={discard}
      />
      <ConfirmSaveModal
        open={confirmOpen}
        isEditing={isEditing}
        saving={saving}
        workoutName={displayName}
        exerciseCount={exerciseCount}
        error={error}
        onClose={() => setConfirmOpen(false)}
        onSave={save}
      />
    </div>
  );
}
