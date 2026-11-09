import Link from "next/link";
import { Play } from "@phosphor-icons/react";

const heroHatchStyle = {
  background:
    "repeating-linear-gradient(-45deg, rgba(10,10,11,.14) 0 8px, transparent 8px 16px)",
};

// The loud accent "start / resume workout" button on Home.
// `large` is the full-width mobile panel; `compact` sits beside the greeting
// on desktop.
export function StartWorkoutLink({
  isResuming,
  size,
}: {
  isResuming: boolean;
  size: "large" | "compact";
}) {
  const isLarge = size === "large";
  const eyebrow = isResuming ? "PICK UP WHERE YOU LEFT OFF" : "READY WHEN YOU ARE";
  const [firstWord, secondWord] = isResuming
    ? ["RESUME", "WORKOUT"]
    : ["START", "WORKOUT"];

  const wrapStyles = isLarge
    ? "flex items-center justify-between p-7 lg:hidden"
    : "hidden items-center gap-6 py-4 pl-6 pr-5 lg:flex";

  return (
    <Link
      href="/workout/new"
      aria-label={`${firstWord} ${secondWord}`}
      className={`relative overflow-hidden rounded-card bg-accent text-accent-foreground transition hover:brightness-105 ${wrapStyles}`}
    >
      <span
        style={heroHatchStyle}
        className={`pointer-events-none absolute inset-y-0 right-0 ${
          isLarge ? "w-[70px]" : "w-[60px]"
        }`}
      />
      <span className="relative">
        <span className="mono-label text-label font-semibold opacity-70">
          {eyebrow}
        </span>
        <span
          className={`mt-1 block font-display font-black italic uppercase leading-none tracking-tight ${
            isLarge ? "text-3xl" : "text-2xl"
          }`}
        >
          {firstWord}
          {isLarge ? <br /> : " "}
          {secondWord}
        </span>
      </span>
      <span
        className={`relative flex items-center justify-center rounded-full bg-accent-foreground text-accent ${
          isLarge ? "size-14" : "size-11"
        }`}
      >
        <Play weight="fill" className={`ml-0.5 ${isLarge ? "size-6" : "size-5"}`} />
      </span>
    </Link>
  );
}
