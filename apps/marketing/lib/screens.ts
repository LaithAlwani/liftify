// Real screenshots of the Liftify app, captured at iPhone size (390×844 @3x)
// and stored in /public/screens. Swap a file here to change what the site shows.
export type AppScreen = {
  src: string;
  alt: string;
};

export const SCREENS = {
  today: {
    src: "/screens/today.png",
    alt: "Liftify Today screen showing the next planned workout, a weekly goal ring and a streak",
  },
  workout: {
    src: "/screens/workout.png",
    alt: "Logging a workout in Liftify with sets, reps and a rest timer",
  },
  library: {
    src: "/screens/library.png",
    alt: "Liftify exercise library filtered to the equipment you own",
  },
  formGuide: {
    src: "/screens/form-guide.png",
    alt: "A Liftify form guide with photos and step-by-step instructions",
  },
  swap: {
    src: "/screens/swap.png",
    alt: "Liftify suggesting gentler swaps for an exercise",
  },
  progress: {
    src: "/screens/progress.png",
    alt: "Liftify progress screen with weekly charts and personal bests",
  },
} satisfies Record<string, AppScreen>;
