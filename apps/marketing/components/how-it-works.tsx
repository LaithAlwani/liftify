import { PhoneFrame } from "@/components/phone-frame";
import { Reveal } from "@/components/reveal";
import { SectionIntro } from "@/components/section-intro";
import { SCREENS, type AppScreen } from "@/lib/screens";

type Step = {
  number: string;
  title: string;
  body: string;
  screen: AppScreen;
};

const STEPS: Step[] = [
  {
    number: "1",
    title: "Tell it what you have",
    body: "A pair of dumbbells, a resistance band, or nothing at all. Liftify only shows moves you can actually do at home.",
    screen: SCREENS.library,
  },
  {
    number: "2",
    title: "Follow along, one move at a time",
    body: "Every exercise has photos and simple steps. Tap your sets as you go and a rest timer counts down for you.",
    screen: SCREENS.formGuide,
  },
  {
    number: "3",
    title: "See yourself get stronger",
    body: "Your workouts turn into a gentle weekly goal, a streak, and charts that show how far you've come.",
    screen: SCREENS.progress,
  },
];

const stepNumberStyles =
  "flex size-10 items-center justify-center rounded-full bg-accent/15 font-display text-xl font-bold text-accent-strong";

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-y border-border/60 bg-surface-2 py-20 sm:py-24">
      <div className="container-page">
        <SectionIntro
          eyebrow="How it works"
          title="Three steps. No experience needed."
          body="You don't need to know what a “superset” is. Open the app, pick a plan, and it walks you through the rest."
        />

        <ol className="mt-14 grid gap-12 md:grid-cols-3 md:gap-8">
          {STEPS.map((step, index) => (
            <li key={step.number}>
              <Reveal delay={index * 0.08} className="flex flex-col items-center text-center">
                <PhoneFrame
                  screen={step.screen}
                  sizes="(min-width: 768px) 260px, 70vw"
                  className="w-[68%] max-w-[260px] md:w-[82%]"
                />
                <span className={`${stepNumberStyles} mt-8`}>{step.number}</span>
                <h3 className="mt-4 font-display text-2xl font-bold">{step.title}</h3>
                <p className="mt-2 max-w-[34ch] text-base leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
