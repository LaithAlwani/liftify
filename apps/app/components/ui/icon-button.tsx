import * as React from "react";

type Variant = "ghost" | "danger";
type Size = "sm" | "md";

const base =
  "flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring " +
  "disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
  danger: "text-muted-foreground hover:bg-danger/10 hover:text-danger",
};

// Both sizes meet the 44px touch-target minimum; md is a roomier 48px.
const sizes: Record<Size, string> = {
  sm: "size-11",
  md: "size-12",
};

// A consistent circular icon button — use for inline actions like delete/remove.
export function IconButton({
  variant = "ghost",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button
      className={`${base} ${sizes[size]} ${variants[variant]} ${className ?? ""}`.trim()}
      {...props}
    />
  );
}
