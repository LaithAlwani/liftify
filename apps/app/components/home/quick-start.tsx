import Link from "next/link";
import { Play, Plus } from "@phosphor-icons/react";
import { HorizontalScroller } from "@/components/ui/horizontal-scroller";

const MAX_TEMPLATES = 5; // matches the cap enforced in convex/templates.ts

const sectionLabelStyles = "mono-label text-label text-muted-foreground";
const dashedLinkStyles =
  "border-[1.5px] border-dashed border-border-strong text-accent transition-colors hover:border-accent hover:bg-accent/5";

type TemplateSummary = {
  _id: string;
  name: string;
  exercises: unknown[];
};

// Start a workout from a saved template, or prompt to create the first one.
export function QuickStart({ templates }: { templates: TemplateSummary[] }) {
  const hasTemplates = templates.length > 0;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className={sectionLabelStyles}>Quick start</p>
        {hasTemplates && (
          <Link
            href="/templates"
            className="font-mono text-label-lg text-accent hover:underline"
          >
            Manage
          </Link>
        )}
      </div>

      {hasTemplates ? (
        <HorizontalScroller className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {templates.map((template) => {
            const exerciseCount = template.exercises.length;
            return (
              <Link
                key={template._id}
                href={`/workout/new?template=${template._id}`}
                className="flex shrink-0 items-center gap-2.5 rounded-card border border-border bg-card px-3.5 py-3 transition-colors hover:border-accent/40"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <Play weight="fill" className="ml-0.5 size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block max-w-[10rem] truncate font-display text-sm font-extrabold uppercase tracking-tight">
                    {template.name}
                  </span>
                  <span className="mono-label text-label text-muted-foreground">
                    {exerciseCount} {exerciseCount === 1 ? "EXERCISE" : "EXERCISES"}
                  </span>
                </span>
              </Link>
            );
          })}
          {templates.length < MAX_TEMPLATES && (
            <Link
              href="/templates/new"
              aria-label="New template"
              className={`flex shrink-0 items-center gap-2 rounded-card px-4 ${dashedLinkStyles}`}
            >
              <Plus weight="bold" className="size-4" />
              <span className="mono-label text-label-lg">NEW</span>
            </Link>
          )}
        </HorizontalScroller>
      ) : (
        <Link
          href="/templates/new"
          className={`flex items-center justify-between gap-3 rounded-card px-4 py-3.5 ${dashedLinkStyles}`}
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-foreground">
              Create a quick-start template
            </span>
            <span className="mono-label text-label text-muted-foreground">
              Save your go-to days to start in one tap
            </span>
          </span>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <Plus weight="bold" className="size-4" />
          </span>
        </Link>
      )}
    </section>
  );
}
