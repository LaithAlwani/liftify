import type { ReactNode } from "react";
import {
  CalendarCheck,
  DeviceMobile,
  HandHeart,
  ListChecks,
  Scales,
  Timer,
} from "@phosphor-icons/react/dist/ssr";
import { PhoneFrame } from "@/components/phone-frame";
import { Reveal } from "@/components/reveal";
import { SectionIntro } from "@/components/section-intro";
import { SCREENS, type AppScreen } from "@/lib/screens";

type Spotlight = {
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  screen: AppScreen;
  tone: "accent" | "gentle";
};

const SPOTLIGHTS: Spotlight[] = [
  {
    eyebrow: "Gentle swaps",
    title: "Something doesn't feel right? Swap it.",
    body: "Tell Liftify if your knees, back or shoulders need extra care. When a move feels off, it suggests an easier one that works the same muscles.",
    points: [
      "Easier alternatives picked for beginners",
      "Respects the equipment you own",
      "A quick “how did that feel?” after each exercise",
    ],
    screen: SCREENS.swap,
    tone: "gentle",
  },
  {
    eyebrow: "Simple logging",
    title: "Tap, rest, repeat.",
    body: "Your plan is laid out for you. Tick off each set with one tap, and the rest timer starts on its own so you never have to guess when to go again.",
    points: [
      "Plans you can reuse every week",
      "Last time's numbers filled in for you",
      "A friendly note when you beat your best",
    ],
    screen: SCREENS.workout,
    tone: "accent",
  },
];

type Perk = { icon: ReactNode; title: string; body: string };

const perkIconStyles = "size-6";
const PERKS: Perk[] = [
  {
    icon: <ListChecks weight="bold" className={perkIconStyles} />,
    title: "Hundreds of form guides",
    body: "Photos and plain-English steps for every move in the library.",
  },
  {
    icon: <CalendarCheck weight="bold" className={perkIconStyles} />,
    title: "Rest days count too",
    body: "Log a walk, a stretch or a rest day and your streak stays alive.",
  },
  {
    icon: <Timer weight="bold" className={perkIconStyles} />,
    title: "A weekly goal you can hit",
    body: "Pick how many days a week suits you. The ring fills as you go.",
  },
  {
    icon: <Scales weight="bold" className={perkIconStyles} />,
    title: "Optional body tracking",
    body: "Log your weight if you want to. A calm trend line, no pressure.",
  },
  {
    icon: <HandHeart weight="bold" className={perkIconStyles} />,
    title: "No jargon",
    body: "“Personal best”, not “1RM PR”. Everything is written for normal people.",
  },
  {
    icon: <DeviceMobile weight="bold" className={perkIconStyles} />,
    title: "Installs like an app",
    body: "Add it to your home screen on iPhone or Android. Nothing to download.",
  },
];

const toneStyles = {
  accent: { eyebrow: "text-accent-strong", dot: "bg-accent", glow: "bg-accent/15" },
  gentle: { eyebrow: "text-gentle-lite", dot: "bg-gentle", glow: "bg-gentle/15" },
};

const perkCardStyles = "h-full rounded-card border border-border bg-card p-6";
const perkIconWrapStyles =
  "flex size-11 items-center justify-center rounded-xl bg-accent/12 text-accent-strong";

export function Features() {
  return (
    <section id="features" className="container-page scroll-mt-20 py-20 sm:py-28">
      <SectionIntro
        eyebrow="Features"
        title="Everything a beginner needs. Nothing that overwhelms."
      />

      <div className="mt-16 flex flex-col gap-24">
        {SPOTLIGHTS.map((spotlight, index) => (
          <SpotlightRow key={spotlight.title} spotlight={spotlight} flip={index % 2 === 1} />
        ))}
      </div>

      <ul className="mt-24 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PERKS.map((perk, index) => (
          <li key={perk.title}>
            <Reveal delay={(index % 3) * 0.06} className={perkCardStyles}>
              <span className={perkIconWrapStyles}>{perk.icon}</span>
              <h3 className="mt-4 font-display text-xl font-bold">{perk.title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
                {perk.body}
              </p>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SpotlightRow({ spotlight, flip }: { spotlight: Spotlight; flip: boolean }) {
  const tone = toneStyles[spotlight.tone];
  const phoneOrder = flip ? "md:order-first" : "";

  return (
    <div className="grid items-center gap-12 md:grid-cols-2">
      <Reveal>
        <p className={`text-sm font-semibold uppercase tracking-[0.12em] ${tone.eyebrow}`}>
          {spotlight.eyebrow}
        </p>
        <h3 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">
          {spotlight.title}
        </h3>
        <p className="mt-4 max-w-[48ch] text-lg leading-relaxed text-muted-foreground">
          {spotlight.body}
        </p>
        <ul className="mt-6 flex flex-col gap-3">
          {spotlight.points.map((point) => (
            <li key={point} className="flex items-center gap-3 text-base text-bright">
              <span className={`size-2 shrink-0 rounded-full ${tone.dot}`} />
              {point}
            </li>
          ))}
        </ul>
      </Reveal>

      <Reveal className={`relative flex justify-center ${phoneOrder}`}>
        <div aria-hidden className={`absolute inset-x-10 top-10 bottom-10 -z-10 rounded-full blur-[90px] ${tone.glow}`} />
        <PhoneFrame
          screen={spotlight.screen}
          sizes="(min-width: 768px) 300px, 70vw"
          className="w-[70%] max-w-[300px]"
        />
      </Reveal>
    </div>
  );
}
