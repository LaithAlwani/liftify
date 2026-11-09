import { Play } from "@phosphor-icons/react";

// The loud accent "start workout" CTA, the same hero treatment as the home
// page start button. `mobile` is the big full-bleed panel; `compact` is the
// narrower version sized for the desktop session rail.
const heroHatchStyle = {
  background:
    "repeating-linear-gradient(-45deg, rgba(10,10,11,.14) 0 8px, transparent 8px 16px)",
};

export function StartWorkoutHero({
  onClick,
  size,
}: {
  onClick: () => void;
  size: "mobile" | "compact";
}) {
  const isMobile = size === "mobile";
  const wrapStyles =
    "relative flex w-full items-center justify-between overflow-hidden rounded-card " +
    "bg-accent text-accent-foreground transition hover:brightness-105";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Start workout"
      className={`${wrapStyles} ${isMobile ? "p-7" : "p-5"}`}
    >
      <span
        style={heroHatchStyle}
        className={`pointer-events-none absolute inset-y-0 right-0 ${
          isMobile ? "w-[70px]" : "w-[60px]"
        }`}
      />
      <span className="relative text-left">
        <span className="mono-label text-label font-semibold opacity-70">
          READY WHEN YOU ARE
        </span>
        <span
          className={`mt-1 block font-display font-black italic uppercase leading-none tracking-tight ${
            isMobile ? "text-3xl" : "text-2xl"
          }`}
        >
          START
          <br />
          WORKOUT
        </span>
      </span>
      <span
        className={`relative flex items-center justify-center rounded-full bg-accent-foreground text-accent ${
          isMobile ? "size-14" : "size-11"
        }`}
      >
        <Play weight="fill" className={`ml-0.5 ${isMobile ? "size-6" : "size-5"}`} />
      </span>
    </button>
  );
}
