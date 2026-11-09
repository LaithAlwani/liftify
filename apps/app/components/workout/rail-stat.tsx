import type { ReactNode } from "react";

// A label/value row in the desktop session rail.
export function RailStat({
  label,
  value,
  spark = false,
  icon,
}: {
  label: string;
  value: ReactNode;
  spark?: boolean;
  icon?: ReactNode;
}) {
  const wrapStyles = spark
    ? "border-spark/40 bg-spark/[0.08]"
    : "border-border bg-card";
  const labelStyles = spark ? "text-spark-lite" : "text-muted-foreground";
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
        className={`font-display text-xl font-black ${spark ? "text-spark" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}
