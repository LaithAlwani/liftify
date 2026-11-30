import type { ReactNode } from "react";

// A label/value row in the desktop session rail.
export function RailStat({
  label,
  value,
  gentle = false,
  icon,
}: {
  label: string;
  value: ReactNode;
  gentle?: boolean;
  icon?: ReactNode;
}) {
  const wrapStyles = gentle
    ? "border-gentle/40 bg-gentle/[0.08]"
    : "border-border bg-card";
  const labelStyles = gentle ? "text-gentle-lite" : "text-muted-foreground";
  return (
    <div
      className={`flex items-center justify-between rounded-field border px-3.5 py-3 ${wrapStyles}`}
    >
      <span
        className={`mono-label flex items-center gap-1.5 text-label ${labelStyles}`}
      >
        {icon}
        {label}
      </span>
      <span
        className={`font-display text-xl font-bold ${gentle ? "text-gentle" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}
