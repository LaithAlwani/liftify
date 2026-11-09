import type { Kind } from "@/lib/prs";
import { round1 } from "@/lib/workout-session";

// The per-exercise weight-mode control on the active card. Standard = total
// load; Bodyweight = weight added on top of body weight; Dumbbell = per-hand.
const MODE_OPTIONS: { key: Kind | undefined; label: string }[] = [
  { key: undefined, label: "Standard" },
  { key: "bodyweight", label: "Bodyweight" },
  { key: "dumbbell", label: "Dumbbell" },
];

export function ModeControl({
  kind,
  bodyWeight,
  unit,
  onChange,
}: {
  kind?: Kind;
  bodyWeight: number;
  unit: string;
  onChange: (kind: Kind | undefined) => void;
}) {
  const hint =
    kind === "bodyweight"
      ? bodyWeight > 0
        ? `Weight adds on top of your body weight (${round1(bodyWeight)} ${unit})`
        : "Log any weight added on top of bodyweight (0 = just you)"
      : kind === "dumbbell"
        ? "Enter one dumbbell's weight — both hands count toward volume"
        : null;
  return (
    <div className="flex flex-col gap-1.5 px-4 pt-3">
      <div className="flex gap-1 rounded-full border border-border-strong bg-surface-3 p-1">
        {MODE_OPTIONS.map((option) => {
          const active = kind === option.key;
          return (
            <button
              key={option.label}
              type="button"
              onClick={() => onChange(option.key)}
              className={`flex-1 rounded-full px-2 py-1.5 font-mono text-label font-semibold uppercase tracking-[0.04em] transition-colors ${
                active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {hint && (
        <p className="text-label leading-snug text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
