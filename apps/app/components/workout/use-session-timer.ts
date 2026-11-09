import { useEffect, useState } from "react";
import { TIMER_KEY, type SessionTimer } from "@/lib/workout-session";

// The overall session clock. It only exists once the user taps "Start workout",
// survives reloads (saved to localStorage) and can be paused and resumed.
// `restoreSaved` is false when editing / repeating, which never resume a clock.
export function useSessionTimer(restoreSaved: boolean) {
  const [timer, setTimer] = useState<SessionTimer | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!restoreSaved) return;
    try {
      const raw = localStorage.getItem(TIMER_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && typeof saved.base === "number") {
        setTimer({
          base: saved.base,
          runningSince:
            typeof saved.runningSince === "number" ? saved.runningSince : null,
        });
      }
    } catch {
      /* ignore corrupt clock */
    }
  }, [restoreSaved]);

  useEffect(() => {
    if (timer === null) return;
    try {
      localStorage.setItem(TIMER_KEY, JSON.stringify(timer));
    } catch {
      /* ignore */
    }
  }, [timer]);

  const running = timer !== null && timer.runningSince !== null;
  const paused = timer !== null && timer.runningSince === null;
  const started = timer !== null;

  useEffect(() => {
    if (!running) return;
    setTick(Date.now());
    const intervalId = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(intervalId);
  }, [running]);

  let elapsedSec: number | null = null;
  if (timer !== null) {
    const liveMs =
      timer.runningSince !== null ? Math.max(0, tick - timer.runningSince) : 0;
    elapsedSec = Math.floor((timer.base + liveMs) / 1000);
  }

  function start() {
    setTimer({ base: 0, runningSince: Date.now() });
  }
  function pause() {
    setTimer((current) =>
      current && current.runningSince !== null
        ? {
            base: current.base + (Date.now() - current.runningSince),
            runningSince: null,
          }
        : current,
    );
  }
  function resume() {
    setTimer((current) =>
      current && current.runningSince === null
        ? { ...current, runningSince: Date.now() }
        : current,
    );
  }

  return { started, running, paused, elapsedSec, start, pause, resume };
}
