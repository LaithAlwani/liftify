"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useQuery } from "convex/react";
import { Lightbulb } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api";

// How often the start/end photos swap to suggest the movement.
const FRAME_INTERVAL_MS = 1000;
const MAX_STEPS = 3;

type PanelView = "form" | "steps";

const toggleWrapStyles = "flex gap-1 rounded-full bg-muted p-1";
const toggleButtonBase =
  "flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const toggleActiveStyles = "bg-card text-foreground shadow-card";
const toggleIdleStyles = "text-muted-foreground hover:text-foreground";

// One general coaching tip shown under the steps. Edit freely.
const COACH_TIP = "Move slowly and with control. If it hurts (not just burns), stop and try a gentler move.";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false, // server render: assume motion is fine
  );
}

// Form guide at the top of the active exercise: alternating start/end photos
// ("Form") or plain-English steps + a coach tip ("Steps").
export function FormPanel({ exerciseName }: { exerciseName: string }) {
  const exercise = useQuery(api.exercises.getByName, { name: exerciseName });
  const [view, setView] = useState<PanelView>("form");
  const [frameIndex, setFrameIndex] = useState(0);
  const prefersReducedMotion = usePrefersReducedMotion();

  const images = exercise?.images ?? [];
  const steps = (exercise?.instructions ?? []).slice(0, MAX_STEPS);
  const canAnimate = images.length > 1 && !prefersReducedMotion && view === "form";

  useEffect(() => {
    if (!canAnimate) return;
    const intervalId = setInterval(
      () => setFrameIndex((current) => (current + 1) % images.length),
      FRAME_INTERVAL_MS,
    );
    return () => clearInterval(intervalId);
  }, [canAnimate, images.length]);

  // Still loading, or a custom exercise with no guide: show nothing.
  if (exercise === undefined) {
    return <div className="mx-4 mt-4 aspect-[4/3] animate-pulse rounded-card bg-muted" />;
  }
  if (exercise === null || (images.length === 0 && steps.length === 0)) {
    return null;
  }

  const currentImage = images[frameIndex % Math.max(1, images.length)];

  return (
    <div className="flex flex-col gap-3 px-4 pt-4">
      <div role="tablist" aria-label="Exercise guide" className={toggleWrapStyles}>
        <button
          type="button"
          role="tab"
          aria-selected={view === "form"}
          onClick={() => setView("form")}
          className={`${toggleButtonBase} ${view === "form" ? toggleActiveStyles : toggleIdleStyles}`}
        >
          Form
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "steps"}
          onClick={() => setView("steps")}
          className={`${toggleButtonBase} ${view === "steps" ? toggleActiveStyles : toggleIdleStyles}`}
        >
          Steps
        </button>
      </div>

      {view === "form" && currentImage && (
        // Fixed aspect ratio reserves space so nothing jumps while images load.
        <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentImage}
            alt={`${exerciseName} form demonstration`}
            loading="lazy"
            className="size-full object-contain"
          />
        </div>
      )}

      {view === "steps" && (
        <div className="rounded-card bg-surface-3 p-4">
          <ol className="flex flex-col gap-3">
            {steps.map((step, stepIndex) => (
              <li key={stepIndex} className="flex gap-3 text-base leading-relaxed">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
                  {stepIndex + 1}
                </span>
                <span className="text-bright">{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 flex gap-2 rounded-field bg-gentle/10 p-3 text-sm leading-relaxed text-gentle-lite">
            <Lightbulb weight="fill" className="mt-0.5 size-4 shrink-0" />
            {COACH_TIP}
          </p>
        </div>
      )}
    </div>
  );
}
