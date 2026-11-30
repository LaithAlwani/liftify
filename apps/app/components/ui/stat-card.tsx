import type { ReactNode } from "react";

// A scoreboard-style stat tile: a small mono label with an inline icon, then a
// loud Archivo-black number. The "gentle" variant (orange) is used for streaks.
export function StatCard({
  label,
  value,
  unit,
  icon,
  variant = "default",
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  icon?: ReactNode;
  variant?: "default" | "gentle";
}) {
  const isGentle = variant === "gentle";
  const cardStyles = `rounded-card border bg-card p-3.5 sm:p-4 ${
    isGentle ? "border-gentle/40" : "border-border"
  }`;
  const labelStyles = `mono-label flex items-center gap-1.5 text-label ${
    isGentle ? "text-gentle-lite" : "text-muted-foreground"
  }`;
  const valueStyles = `font-display text-3xl font-bold leading-none sm:text-4xl ${
    isGentle ? "text-gentle" : ""
  }`;

  return (
    <div className={cardStyles}>
      <span className={labelStyles}>
        {icon}
        {label}
      </span>
      <span className="mt-2 flex items-baseline gap-1.5">
        <span className={valueStyles}>{value}</span>
        {unit && (
          <span className="text-label-lg text-muted-foreground sm:text-xs">
            {unit}
          </span>
        )}
      </span>
    </div>
  );
}
