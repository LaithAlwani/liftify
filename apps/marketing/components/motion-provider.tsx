"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

// "user" keeps fades but drops movement (slides, scale) for people who turn on
// reduced motion. Components must NOT branch on useReducedMotion() for their
// initial state: the server can't know the setting, so content rendered
// "hidden" on the server would never be revealed on the client.
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
