"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { Flame } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api";
import { Card } from "@/components/ui/card";

const RECOVERY_OPTIONS = [
  { type: "rest", label: "Rest day" },
  { type: "cardio", label: "Cardio" },
  { type: "stretching", label: "Stretching" },
] as const;

// Lets the user keep their streak alive on a day they are not lifting.
export function RecoveryCard() {
  const logCheckin = useMutation(api.checkins.create);
  const [note, setNote] = useState<string | null>(null);

  async function logRecovery(type: (typeof RECOVERY_OPTIONS)[number]["type"]) {
    setNote(null);
    try {
      await logCheckin({ type });
      setNote("Logged — your streak is safe.");
    } catch {
      setNote("Could not log that. Try again.");
    }
  }

  return (
    <Card className="flex flex-col gap-3 p-5">
      <div>
        <h2 className="mono-label flex items-center gap-2 text-label-lg text-spark-lite">
          <Flame weight="fill" className="size-3.5 text-spark" />
          Keep your streak
        </h2>
        <p className="mt-2 text-xs text-muted-foreground">
          Not lifting today? Log active recovery so your streak stays alive.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {RECOVERY_OPTIONS.map((option) => (
          <button
            key={option.type}
            onClick={() => logRecovery(option.type)}
            className="rounded-full border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:border-accent hover:bg-accent/5"
          >
            {option.label}
          </button>
        ))}
      </div>
      {note && <p className="text-xs font-medium text-accent">{note}</p>}
    </Card>
  );
}
