import { Barbell } from "@phosphor-icons/react";

// The steel diagonal-hatch tile used behind an exercise with no image.
const tileGradientStyle = {
  background: "repeating-linear-gradient(45deg,#1c1c22 0 6px,#17171b 6px 12px)",
};

// The diagonal-hatch tile (or the real image) shown beside an exercise name.
export function ExerciseThumb({
  image,
  size,
}: {
  image?: string;
  size: "sm" | "lg";
}) {
  const sizeClass = size === "lg" ? "size-11" : "size-10";
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        loading="lazy"
        className={`${sizeClass} shrink-0 rounded-[10px] bg-white object-cover`}
      />
    );
  }
  return (
    <span
      style={tileGradientStyle}
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-[10px] text-dim`}
    >
      <Barbell className="size-5" />
    </span>
  );
}
