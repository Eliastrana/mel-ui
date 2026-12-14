// components/ski/SnowmanGameAd.tsx
"use client";

import Link from "next/link";

export default function SnowmanGameAd() {
  return (
    <div className="mx-auto  mt-10">
      <div className="relative overflow-hidden rounded-xl border border-sky-100 bg-gradient-to-br from-sky-100 via-sky-50 to-white shadow-lg dark:border-slate-700 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950">
        {/* background decoration */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-10 -left-8 h-40 w-40 rounded-full bg-white/60 blur-2xl" />
          <div className="absolute -top-12 right-0 h-48 w-56 rounded-full bg-sky-200/40 blur-2xl" />
          <div className="absolute bottom-0 left-0 right-0 h-20 bg-white/95 dark:bg-slate-100/90 shadow-[0_-12px_40px_rgba(148,163,184,0.45)]" />
          {[10, 25, 45, 65, 85].map((x, i) => (
            <div
              key={x}
              className="absolute bottom-16 w-2 rounded-full bg-emerald-800/90"
              style={{
                left: `${x}%`,
                height: 18 + (i % 3) * 6,
              }}
            />
          ))}
        </div>

        <div className="relative flex flex-col gap-4 px-5 py-5 md:flex-row md:items-center md:px-8 md:py-6">
          {/* Left: text */}
          <div className="flex-1 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-900/90 px-3 py-1 text-[11px] font-medium text-sky-50 dark:bg-sky-200 dark:text-sky-900">
              <span>Nyhet</span>
              <span className="h-[3px] w-[3px] rounded-full bg-sky-200/80 dark:bg-sky-900/80" />
              <span>Mini-spill på siden</span>
            </div>

            <h2 className="text-xl font-bold text-sky-950 md:text-2xl dark:text-sky-50">
              ⛄ Snømann-spillet – klarer du topplista?
            </h2>

            <p className="max-w-xl text-sm text-sky-800/90 dark:text-sky-100/80">
              Et lite vinterspill. snømenn dukker opp over hele brettet – klikk
              dem før de forsvinner, og jag en plass på highscoren.
            </p>

            <div className="flex flex-wrap items-center gap-3 text-[11px] text-sky-800/80 dark:text-sky-100/80">
              <div className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-1 shadow-sm dark:bg-slate-900/80">
                <span>🎯</span>
                <span>45 sekunder per runde</span>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-1 shadow-sm dark:bg-slate-900/80">
                <span>🏆</span>
                <span>Toppliste på Meløya</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/snowgame"
                className="inline-flex items-center justify-center rounded-full bg-sky-900 px-4 py-2 text-sm font-semibold text-sky-50 shadow-md shadow-sky-900/30 transition hover:bg-sky-950 active:scale-95 dark:bg-sky-200 dark:text-sky-900 dark:hover:bg-sky-100"
              >
                Spill
              </Link>
            </div>
          </div>

          {/* Right: tiny “preview” card */}
          <div className="mt-3 w-full max-w-[180px] self-center rounded-2xl  p-2 text-[11px]   md:mt-0 md:self-auto">
            <div className="text-9xl drop-shadow-sm">⛄️</div>
          </div>
        </div>
      </div>
    </div>
  );
}
