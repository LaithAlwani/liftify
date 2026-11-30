import { Smiley, SmileyMeh, HandPalm, type Icon } from "@phosphor-icons/react";
import type { Comfort } from "@/lib/workout-session";

type ComfortOption = {
  value: Comfort;
  label: string;
  icon: Icon;
  activeStyles: string;
};

// Edit labels here. "skip" also collapses the exercise so you can move on.
const COMFORT_OPTIONS: ComfortOption[] = [
  {
    value: "great",
    label: "Felt great",
    icon: Smiley,
    activeStyles: "border-accent bg-accent/15 text-accent",
  },
  {
    value: "tight",
    label: "A bit tight",
    icon: SmileyMeh,
    activeStyles: "border-gentle bg-gentle/15 text-gentle-lite",
  },
  {
    value: "skip",
    label: "Skip next time",
    icon: HandPalm,
    activeStyles: "border-danger bg-danger/10 text-danger",
  },
];

const optionBaseStyles =
  "flex min-h-12 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-field border px-2 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const optionIdleStyles =
  "border-border bg-surface-3 text-muted-foreground hover:text-foreground";

// Quick "how did that feel?" check shown once every set is done.
export function ComfortCheck({
  value,
  onChange,
}: {
  value?: Comfort;
  onChange: (comfort: Comfort) => void;
}) {
  return (
    <fieldset className="mx-4 mb-3 rounded-card bg-surface-3/60 p-3">
      <legend className="sr-only">How did this exercise feel?</legend>
      <p aria-hidden className="mb-2 text-sm font-semibold text-bright">
        How did that feel?
      </p>
      <div className="flex gap-2">
        {COMFORT_OPTIONS.map((option) => {
          const isSelected = value === option.value;
          const OptionIcon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(option.value)}
              className={`${optionBaseStyles} ${isSelected ? option.activeStyles : optionIdleStyles}`}
            >
              <OptionIcon weight={isSelected ? "fill" : "regular"} className="size-5" />
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
