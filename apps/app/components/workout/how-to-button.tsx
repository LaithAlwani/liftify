import { Info } from "@phosphor-icons/react";

export function HowToButton({
  name,
  onClick,
}: {
  name: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`How to do ${name}`}
      title="How-to & instructions"
      className="shrink-0 text-muted-foreground transition-colors hover:text-accent"
    >
      <Info className="size-5" />
    </button>
  );
}
