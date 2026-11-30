"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { Check } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api";
import { Card } from "@/components/ui/card";
import {
  GYM_EQUIPMENT_OPTIONS,
  HOME_EQUIPMENT_OPTIONS,
  SENSITIVE_AREA_OPTIONS,
  type EquipmentOption,
} from "@/lib/exercise-filters";

const cardBodyStyles = "flex flex-col gap-5 p-5";
const cardTitleStyles = "font-display text-lg font-semibold";
const groupLabelStyles = "text-sm font-semibold";
const helperTextStyles = "mt-0.5 text-sm leading-snug text-muted-foreground";
const toggleGridStyles = "mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2";
const toggleBaseStyles =
  "flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-field border px-4 text-left text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const toggleOnStyles = "border-accent bg-accent/10 text-foreground";
const toggleOffStyles = "border-border text-muted-foreground hover:text-foreground";
const goalInputStyles =
  "h-12 w-28 rounded-field border border-border bg-background px-3 text-center text-lg font-semibold tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function ToggleOption({
  label,
  isOn,
  onToggle,
}: {
  label: string;
  isOn: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={onToggle}
      className={`${toggleBaseStyles} ${isOn ? toggleOnStyles : toggleOffStyles}`}
    >
      {label}
      <span
        className={`flex size-6 shrink-0 items-center justify-center rounded-md border ${
          isOn ? "border-accent bg-accent text-accent-foreground" : "border-border-strong"
        }`}
      >
        {isOn && <Check weight="bold" className="size-4" />}
      </span>
    </button>
  );
}

function toggleValue(values: string[], value: string) {
  return values.includes(value)
    ? values.filter((existing) => existing !== value)
    : [...values, value];
}

// Equipment owned, areas to be gentle with, and a body-weight goal. These tune
// the exercise library, picker, gentle swaps and the Today weight card.
// The parent passes a `key` built from the saved values, so this remounts with
// fresh state if they change elsewhere (e.g. a units switch converts the goal).
export function BeginnerPreferencesCard({
  equipment,
  sensitiveAreas,
  goalWeight,
  unit,
}: {
  equipment: string[];
  sensitiveAreas: string[];
  goalWeight?: number;
  unit: string;
}) {
  const savePreferences = useMutation(api.users.setBeginnerPreferences);
  const [selectedEquipment, setSelectedEquipment] = useState(equipment);
  const [selectedAreas, setSelectedAreas] = useState(sensitiveAreas);
  const [goalText, setGoalText] = useState(goalWeight ? String(goalWeight) : "");

  function handleToggleEquipment(value: string) {
    const nextEquipment = toggleValue(selectedEquipment, value);
    setSelectedEquipment(nextEquipment);
    savePreferences({ equipment: nextEquipment });
  }

  function handleToggleArea(value: string) {
    const nextAreas = toggleValue(selectedAreas, value);
    setSelectedAreas(nextAreas);
    savePreferences({ sensitiveAreas: nextAreas });
  }

  function handleSaveGoal() {
    const parsedGoal = Number(goalText);
    const goalToSave = goalText.trim() === "" || !Number.isFinite(parsedGoal) ? 0 : parsedGoal;
    savePreferences({ goalWeight: goalToSave });
  }

  function renderEquipmentOptions(options: EquipmentOption[]) {
    return options.map((option) => (
      <ToggleOption
        key={option.value}
        label={option.label}
        isOn={selectedEquipment.includes(option.value)}
        onToggle={() => handleToggleEquipment(option.value)}
      />
    ));
  }

  return (
    <Card className={cardBodyStyles}>
      <h3 className={cardTitleStyles}>Your setup</h3>

      <div>
        <p className={groupLabelStyles}>Equipment I have</p>
        <p className={helperTextStyles}>
          The library and exercise picker will only show moves you can do.
          Bodyweight moves are always included.
        </p>
        <div className={toggleGridStyles}>{renderEquipmentOptions(HOME_EQUIPMENT_OPTIONS)}</div>
        <p className="mt-4 text-sm font-medium text-muted-foreground">At the gym</p>
        <div className={toggleGridStyles}>{renderEquipmentOptions(GYM_EQUIPMENT_OPTIONS)}</div>
      </div>

      <div>
        <p className={groupLabelStyles}>Areas to be gentle with</p>
        <p className={helperTextStyles}>
          &quot;Gentler move&quot; suggestions will avoid exercises that load these areas.
        </p>
        <div className={toggleGridStyles}>
          {SENSITIVE_AREA_OPTIONS.map((option) => (
            <ToggleOption
              key={option.value}
              label={option.label}
              isOn={selectedAreas.includes(option.value)}
              onToggle={() => handleToggleArea(option.value)}
            />
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="goal-weight" className={groupLabelStyles}>
          Goal body weight
        </label>
        <p className={helperTextStyles}>Shown on Today next to your weight trend. Leave empty for none.</p>
        <div className="mt-3 flex items-center gap-2">
          <input
            id="goal-weight"
            inputMode="decimal"
            value={goalText}
            onChange={(event) => setGoalText(event.target.value)}
            onBlur={handleSaveGoal}
            placeholder="—"
            className={goalInputStyles}
          />
          <span className="text-base text-muted-foreground">{unit}</span>
        </div>
      </div>
    </Card>
  );
}
