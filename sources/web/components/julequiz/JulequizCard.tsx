"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { QUIZ_END } from "@/lib/julequiz";

const never = () => () => {};
const current = () => Date.now() < new Date(`${QUIZ_END}T23:59:59+01:00`).getTime() + 7 * 86_400_000;

/** The advent quiz on the front page; it leaves again a week after the last day. */
export default function JulequizCard() {
  // Decided in the browser, so a cached front page cannot keep showing it after Christmas.
  const show = useSyncExternalStore(never, current, () => false);
  if (!show) return null;
  return (
    <section className="container mx-auto mt-8 max-w-4xl px-4">
      <Link href="/julequiz" className="flex items-center gap-4 rounded-3xl bg-gradient-to-br from-[#7E1F27] via-[#B3383A] to-[#D9694C] p-5 text-white transition hover:brightness-110">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-[#B3383A]">
          <span aria-hidden className="material-symbols-outlined text-3xl">redeem</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-2xl font-bold">Julequiz: 10 dager med quiz!</span>
          <span className="block text-white/85">Fra 15. til 24. desember</span>
        </span>
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#0B2B29]">
          <span className="material-symbols-outlined">chevron_right</span>
        </span>
      </Link>
    </section>
  );
}
