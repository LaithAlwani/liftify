"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { RestPacer } from "@/components/rest-pacer";

const STORAGE_KEY = "liftify:rest-ends-at";
const TOTAL_STORAGE_KEY = "liftify:rest-total";

function beep() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.type = "sine";
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
    o.start();
    o.stop(ctx.currentTime + 0.45);
    o.onended = () => ctx.close();
  } catch {
    /* audio unavailable */
  }
}

// Five buzzes (200ms) separated by short pauses.
const DONE_VIBRATION = [200, 140, 200, 140, 200, 140, 200, 140, 200];

type RestApi = {
  remaining: number | null;
  start: (sec: number) => void;
  adjust: (delta: number) => void;
  stop: () => void;
};

const RestContext = createContext<RestApi | null>(null);

export function useRest() {
  const ctx = useContext(RestContext);
  if (!ctx) throw new Error("useRest must be used within <RestTimerProvider>");
  return ctx;
}

export function RestTimerProvider({ children }: { children: ReactNode }) {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  // Full length of the current rest, so the ring can show how much is left.
  const [totalSeconds, setTotalSeconds] = useState(60);
  const [now, setNow] = useState(0);
  const firedRef = useRef(false);
  const endsAtRef = useRef<number | null>(null);

  useEffect(() => {
    endsAtRef.current = endsAt;
  }, [endsAt]);

  // Restore a still-running timer after a reload.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const t = Number(raw);
        if (Number.isFinite(t) && t > Date.now()) {
          setEndsAt(t);
          const savedTotal = Number(localStorage.getItem(TOTAL_STORAGE_KEY));
          if (Number.isFinite(savedTotal) && savedTotal > 0) {
            setTotalSeconds(savedTotal);
          }
        } else localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      /* ignore */
    }
  }, []);

  // Persist the target time and tick while it runs.
  useEffect(() => {
    if (endsAt === null) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, String(endsAt));
    } catch {
      /* ignore */
    }
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [endsAt]);

  const remaining =
    endsAt !== null ? Math.max(0, Math.round((endsAt - now) / 1000)) : null;

  // Alert + clear when it reaches zero.
  useEffect(() => {
    if (endsAt === null) {
      firedRef.current = false;
      return;
    }
    if (remaining === 0 && !firedRef.current) {
      firedRef.current = true;
      beep();
      try {
        navigator.vibrate?.(DONE_VIBRATION);
      } catch {
        /* vibration unsupported */
      }
      setEndsAt(null);
    }
  }, [remaining, endsAt]);

  const start = useCallback((sec: number) => {
    firedRef.current = false;
    setTotalSeconds(sec);
    try {
      localStorage.setItem(TOTAL_STORAGE_KEY, String(sec));
    } catch {
      /* ignore */
    }
    setEndsAt(Date.now() + sec * 1000);
  }, []);
  const adjust = useCallback((delta: number) => {
    const base = endsAtRef.current ?? Date.now();
    setEndsAt(Math.max(Date.now() + 1000, base + delta * 1000));
    setTotalSeconds((previous) => Math.max(1, previous + delta));
  }, []);
  const stop = useCallback(() => setEndsAt(null), []);

  return (
    <RestContext.Provider value={{ remaining, start, adjust, stop }}>
      {children}
      {remaining !== null && (
        <RestPacer
          remainingSeconds={remaining}
          totalSeconds={totalSeconds}
          onAdjust={adjust}
          onSkip={stop}
        />
      )}
    </RestContext.Provider>
  );
}
