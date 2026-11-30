import { buttonClass } from "@/components/ui/button";
import { SIGN_UP_URL } from "@/lib/site";

const panelStyles =
  "relative overflow-hidden rounded-[28px] border border-accent/25 bg-card px-6 py-16 text-center sm:py-20";
const glowStyles =
  "pointer-events-none absolute left-1/2 top-0 size-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/20 blur-[100px]";

export function CTA() {
  return (
    <section className="container-page pb-20 sm:pb-28">
      <div className={panelStyles}>
        <div aria-hidden className={glowStyles} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-mark.png" alt="" className="relative mx-auto size-16 object-contain" />
        <h2 className="relative mt-5 font-display text-4xl font-bold leading-tight sm:text-5xl">
          Your first workout is a few taps away.
        </h2>
        <p className="relative mx-auto mt-4 max-w-[40ch] text-lg text-muted-foreground">
          Start small. Ten minutes in your living room counts. Liftify will take
          it from there.
        </p>
        <div className="relative mt-8 flex justify-center">
          <a href={SIGN_UP_URL} className={buttonClass("primary", "lg")}>
            Start free
          </a>
        </div>
      </div>
    </section>
  );
}
