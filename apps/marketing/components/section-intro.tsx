// The small label + big title + supporting line that opens each section.
export function SectionIntro({
  eyebrow,
  title,
  body,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  body?: string;
  align?: "center" | "left";
}) {
  const alignStyles = align === "center" ? "mx-auto text-center" : "";

  return (
    <div className={`max-w-[640px] ${alignStyles}`}>
      <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-strong">
        {eyebrow}
      </p>
      <h2 className="mt-3 font-display text-4xl font-bold leading-[1.05] sm:text-5xl">
        {title}
      </h2>
      {body && (
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{body}</p>
      )}
    </div>
  );
}
