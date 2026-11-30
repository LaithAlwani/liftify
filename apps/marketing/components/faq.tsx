import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import { SectionIntro } from "@/components/section-intro";

type Question = { question: string; answer: string };

const QUESTIONS: Question[] = [
  {
    question: "I've never worked out before. Is this for me?",
    answer:
      "Yes, that's exactly who it's for. Every exercise comes with photos and simple steps, and beginner-friendly moves are shown first.",
  },
  {
    question: "Do I need a gym or special equipment?",
    answer:
      "No. Choose what you have at home (dumbbells, resistance bands, or nothing at all) and Liftify only suggests moves you can do with it.",
  },
  {
    question: "What if an exercise hurts or feels awkward?",
    answer:
      "Tap “swap” and Liftify offers a gentler move for the same muscles. You can also tell it to go easy on your knees, back or shoulders.",
  },
  {
    question: "Is it really free?",
    answer: "Yes. No subscription, no ads, no card. You only need an account to save your workouts.",
  },
  {
    question: "Does it work on iPhone and Android?",
    answer:
      "It runs in your phone's browser, and you can add it to your home screen so it opens like any other app.",
  },
];

const itemStyles =
  "group rounded-card border border-border bg-card px-5 transition-colors open:border-border-strong";
const summaryStyles =
  "flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-left font-display text-xl font-semibold [&::-webkit-details-marker]:hidden";

export function Faq() {
  return (
    <section id="faq" className="container-page scroll-mt-20 pb-20 sm:pb-28">
      <SectionIntro eyebrow="Questions" title="Good questions to ask." />

      <div className="mx-auto mt-12 flex max-w-[720px] flex-col gap-3">
        {QUESTIONS.map((item) => (
          <details key={item.question} className={itemStyles}>
            <summary className={summaryStyles}>
              {item.question}
              <CaretDown
                weight="bold"
                className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
              />
            </summary>
            <p className="pb-5 text-base leading-relaxed text-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
