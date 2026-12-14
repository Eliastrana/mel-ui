"use client";

import { motion, useReducedMotion } from "framer-motion";

const CONFETTI = ["#FFFFFF", "#A9E2C8", "#2FA36B", "#D9534A", "#F08A84"];
// Fixed pseudo-random numbers, so the server and the browser draw the same thing.
const spread = (i: number, mod: number) => (i * 7919 + 104729) % mod;

export function Snow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      <style>{"@keyframes julequiz-snow { from { transform: translateY(-5vh) } to { transform: translateY(105vh) } }"}</style>
      {Array.from({ length: 40 }, (_, i) => {
        const size = 3 + (spread(i, 7));
        const seconds = 9 + spread(i, 11);
        return (
          <span
            key={i}
            className="absolute top-0 rounded-full bg-white"
            style={{ left: `${spread(i * 3, 100)}%`, width: size, height: size, opacity: 0.25 + spread(i, 5) / 10, animation: `julequiz-snow ${seconds}s linear ${-spread(i * 5, seconds)}s infinite` }}
          />
        );
      })}
    </div>
  );
}

export function Confetti({ burst }: { burst: number }) {
  const still = useReducedMotion();
  if (!burst || still) return null;
  return (
    <div key={burst} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 60 }, (_, i) => (
        <motion.span
          key={i}
          className="absolute left-1/2 top-1/3 block h-3 w-2 rounded-sm"
          style={{ background: CONFETTI[i % CONFETTI.length] }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: spread(i, 520) - 260, y: [0, -80 - spread(i * 3, 180), 420], rotate: spread(i, 720) - 360, opacity: [1, 1, 0] }}
          transition={{ duration: 1.6, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}
