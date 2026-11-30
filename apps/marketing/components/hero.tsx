"use client";

import { motion, type Variants } from "motion/react";
import { CheckCircle, Leaf } from "@phosphor-icons/react";
import { PhoneFrame } from "@/components/phone-frame";
import { buttonClass } from "@/components/ui/button";
import { SCREENS } from "@/lib/screens";
import { SIGN_UP_URL } from "@/lib/site";

const EASE = [0.21, 0.47, 0.32, 0.98] as const;

const copyContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const copyItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

const REASSURANCES = ["Free forever", "No gym needed", "Works on any phone"];

const eyebrowStyles =
  "inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3.5 py-1.5 text-sm font-medium text-bright";
const headlineStyles =
  "font-display text-5xl font-bold leading-[1.02] sm:text-6xl lg:text-[4.25rem]";
const glowStyles =
  "animate-glow-drift pointer-events-none absolute -z-10 rounded-full bg-accent/20 blur-[110px]";

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className={`${glowStyles} -right-24 top-10 size-[34rem]`} />
      <div aria-hidden className={`${glowStyles} -left-40 bottom-0 size-[22rem] bg-gentle/10`} />

      <div className="container-page grid items-center gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28">
        <motion.div
          variants={copyContainer}
          initial="hidden"
          animate="show"
          className="flex flex-col items-start gap-6"
        >
          <motion.span variants={copyItem} className={eyebrowStyles}>
            <Leaf weight="fill" className="size-4 text-accent-strong" />
            Made for total beginners
          </motion.span>

          <motion.h1 variants={copyItem} className={headlineStyles}>
            Start working out at home,{" "}
            <span className="text-accent-strong">without feeling lost.</span>
          </motion.h1>

          <motion.p
            variants={copyItem}
            className="max-w-[46ch] text-lg leading-relaxed text-muted-foreground sm:text-xl"
          >
            Liftify shows you what to do, how to do it safely, and quietly keeps
            track of how far you&apos;ve come. Built for dumbbells, bands and
            plain bodyweight.
          </motion.p>

          <motion.div
            variants={copyItem}
            className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row"
          >
            <a href={SIGN_UP_URL} className={buttonClass("primary", "lg")}>
              Start your first workout
            </a>
            <a href="#how-it-works" className={buttonClass("secondary", "lg")}>
              See how it works
            </a>
          </motion.div>

          <motion.ul
            variants={copyItem}
            className="flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-muted-foreground"
          >
            {REASSURANCES.map((reassurance) => (
              <li key={reassurance} className="flex items-center gap-1.5">
                <CheckCircle weight="fill" className="size-4 text-accent" />
                {reassurance}
              </li>
            ))}
          </motion.ul>
        </motion.div>

        <HeroPhones />
      </div>
    </section>
  );
}

// Two real screens: Today in front, a workout in progress peeking behind.
function HeroPhones() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: EASE, delay: 0.15 }}
      className="relative mx-auto h-[560px] w-full max-w-[400px] sm:h-[620px]"
    >
      <div className="absolute right-0 top-12 w-[60%] rotate-[5deg] opacity-75">
        <PhoneFrame screen={SCREENS.workout} sizes="(min-width: 1024px) 240px, 55vw" />
      </div>
      <div className="absolute left-0 top-0 w-[68%] -rotate-[3deg]">
        <PhoneFrame screen={SCREENS.today} priority sizes="(min-width: 1024px) 280px, 65vw" />
      </div>
    </motion.div>
  );
}
