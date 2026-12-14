"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { PortableText } from "@portabletext/react";

import type { Reiseguide } from "@/types/reiseguide";
import MapComponent from "@/components/map/MapComponent";
import CompactLocationsGrid from "@/components/lokasjoner/CompactLocationsGrid";

function kindLabel(kind?: string) {
    switch (kind) {
        case "arrival":
            return "Arrival";
        case "transport":
            return "Transport";
        case "shopping":
            return "Shopping";
        case "food":
            return "Food";
        case "sleep":
            return "Sleep";
        case "experience":
            return "Experiences";
        default:
            return "Step";
    }
}

function clamp(n: number, min: number, max: number) {
    return Math.max(min, Math.min(max, n));
}

export default function GuideView({ guide }: { guide: Reiseguide }) {
    const [activeStep, setActiveStep] = useState(0);

    const cardScrollRef = useRef<HTMLDivElement | null>(null);

    // NEW: for swipeable route rail + auto-scroll to active
    const railRef = useRef<HTMLDivElement | null>(null);
    const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const steps = guide.steps ?? [];
    const total = Math.max(steps.length, 1);
    const current = steps[activeStep];

    // De-dupe all locations (fallback)
    const allLocations = useMemo(() => {
        const locs = steps.flatMap((s) => s.locations ?? []);
        const map = new Map<string, any>();
        for (const l of locs) map.set(l._id, l);
        return Array.from(map.values());
    }, [steps]);

    // Locations shown on map + list = active step (fallback: all)
    const activeLocations =
        (current?.locations?.length ? current.locations : allLocations) ?? [];

    // Scroll card to top on step change (feels like "chapter jump")
    useEffect(() => {
        cardScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }, [activeStep]);

    // NEW: auto-scroll the rail so active item stays in view (mobile swipe UX)
    useEffect(() => {
        const rail = railRef.current;
        const btn = itemRefs.current[activeStep];
        if (!rail || !btn) return;

        const railRect = rail.getBoundingClientRect();
        const btnRect = btn.getBoundingClientRect();

        const leftOverflow = btnRect.left < railRect.left;
        const rightOverflow = btnRect.right > railRect.right;

        if (leftOverflow || rightOverflow) {
            const target = btn.offsetLeft - (rail.clientWidth / 2 - btn.clientWidth / 2);
            rail.scrollTo({ left: target, behavior: "smooth" });
        }
    }, [activeStep]);

    const progress = Math.round(((activeStep + 1) / total) * 100);

    const goPrev = () => setActiveStep((s) => clamp(s - 1, 0, total - 1));
    const goNext = () => setActiveStep((s) => clamp(s + 1, 0, total - 1));

    // IMPORTANT: give map extra LEFT padding so pins aren't hidden behind the overlay card.
    // Adjust left padding if you change card width.
    const fitPadding = { top: 90, right: 90, bottom: 90, left: 560 };

    return (
        <div className="relative min-h-screen">
            {/* FULLSCREEN MAP */}
            <div className="fixed inset-0">
                <MapComponent
                    locations={activeLocations}
                    autoFitBounds
                    fitPadding={fitPadding}
                    initialZoom={12}
                />
                {/* subtle overlay so UI reads better */}
                <div className="absolute inset-0 bg-black/10 dark:bg-black/30 pointer-events-none" />
            </div>

            {/* FLOATING OVERLAY CARD (LEFT) */}
            <section
                className={[
                    "fixed z-10",
                    "left-4 right-4 bottom-4 md:left-6 md:top-6 md:bottom-6 md:right-auto",
                    "md:w-[520px] lg:w-1/3",
                    "rounded-3xl",
                    "bg-white/90 dark:bg-[#0f0f0f]/85 backdrop-blur-xl",
                    "border border-neutral-200/70 dark:border-neutral-800/70",
                    "shadow-2xl",
                    "overflow-hidden",
                ].join(" ")}
                aria-label="Journey overlay"
            >
                <div
                    ref={cardScrollRef}
                    className="max-h-[78vh] md:max-h-full h-full overflow-y-auto px-5 py-6 md:px-7 md:py-8"
                >
                    {/* Header */}
                    <header className="flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                                <h1 className="text-3xl md:text-4xl font-semibold break-words">
                                    {guide.title}
                                </h1>
                                {guide.description && (
                                    <p className="mt-2 text-sm md:text-base text-neutral-700 dark:text-neutral-300">
                                        {guide.description}
                                    </p>
                                )}
                            </div>

                            <div className="shrink-0 text-right">
                                <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                                    Journey
                                </p>
                                <p className="text-sm font-semibold">
                                    Step {activeStep + 1} / {total}
                                </p>
                            </div>
                        </div>

                        {/* Progress (animated) */}
                        <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                            <div
                                className="h-full bg-[#0e6b63] dark:bg-white transition-[width] duration-500 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </header>

                    {/* Route rail (swipeable on mobile with snap + fade edges) */}
                    <nav className="mt-6">
                        <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400 mb-3">
                            Route
                        </p>

                        <div className="relative">
                            {/* left/right fade edges (discoverability for swipe) */}

                            <div
                                ref={railRef}
                                className={[
                                    "overflow-x-auto pb-2",
                                    "scroll-smooth",
                                    "snap-x snap-mandatory",
                                    "[-webkit-overflow-scrolling:touch]",
                                    "scrollbar-none", // optional (add CSS utility if you don't have it)
                                ].join(" ")}
                            >
                                <ol className="flex gap-3 pr-6">
                                    {steps.map((s, idx) => {
                                        const isActive = idx === activeStep;
                                        const passed = idx < activeStep;

                                        return (
                                            <li
                                                key={`${s.title}-${idx}`}
                                                className={[
                                                    "shrink-0 snap-start",
                                                    // Mobile sizing for swipe cards; desktop collapses naturally
                                                    "w-[84%] sm:w-[70%] md:w-auto",
                                                ].join(" ")}
                                            >
                                                <button
                                                    ref={(el) => {
                                                        itemRefs.current[idx] = el;
                                                    }}
                                                    onClick={() => setActiveStep(idx)}
                                                    className={[
                                                        "w-full",
                                                        "flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition border",
                                                        isActive
                                                            ? "border-transparent bg-[#0e6b63] text-white dark:bg-white dark:text-black"
                                                            : "border-neutral-200/70 dark:border-neutral-800/70 bg-white/60 dark:bg-[#0f2f2d]/40 text-neutral-800 dark:text-neutral-100",
                                                    ].join(" ")}
                                                    aria-current={isActive ? "step" : undefined}
                                                >
                          <span
                              className={[
                                  "inline-flex h-3 w-3 rounded-full",
                                  isActive
                                      ? "bg-white dark:bg-black"
                                      : passed
                                          ? "bg-[#0e6b63] dark:bg-white"
                                          : "bg-black/20 dark:bg-white/20",
                              ].join(" ")}
                          />
                                                    <span className="min-w-0">
                            <span className="block text-xs opacity-80">
                              {s.kind ? kindLabel(s.kind) : `Step ${idx + 1}`}
                            </span>
                            <span className="block font-semibold max-w-[260px] truncate">
                              {s.title}
                            </span>
                          </span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </div>
                        </div>
                    </nav>

                    {/* Current step */}
                    <section className="mt-7 flex flex-col gap-6">
                        <div>
                            <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                                {current?.kind ? kindLabel(current.kind) : "Step"}
                            </p>
                            <h2 className="text-2xl md:text-3xl font-semibold mt-1">
                                {current?.title}
                            </h2>

                            {current?.body?.length ? (
                                <div className="prose dark:prose-invert max-w-none mt-4">
                                    <PortableText value={current.body} />
                                </div>
                            ) : null}
                        </div>

                        <div className="flex flex-col gap-4">
                            <div className="flex items-end justify-between gap-4">
                                <h3 className="text-xl md:text-2xl font-semibold">Stops</h3>
                                <p className="text-sm text-neutral-600 dark:text-neutral-300">
                                    {activeLocations.length} place(s)
                                </p>
                            </div>

                            <CompactLocationsGrid locations={activeLocations} showContact />
                        </div>
                    </section>

                    {/* Controls */}
                    <footer className="mt-10 flex items-center justify-between gap-3">
                        <button
                            onClick={goPrev}
                            disabled={activeStep === 0}
                            className={[
                                "px-4 py-2 rounded-xl border transition",
                                "border-neutral-200/70 dark:border-neutral-800/70",
                                "bg-white/60 dark:bg-[#0f2f2d]/40",
                                "disabled:opacity-40 disabled:cursor-not-allowed",
                            ].join(" ")}
                        >
                            ← Previous
                        </button>

                        <button
                            onClick={goNext}
                            disabled={activeStep === total - 1}
                            className={[
                                "px-4 py-2 rounded-xl transition font-semibold",
                                "bg-[#0e6b63] text-white dark:bg-white dark:text-black",
                                "disabled:opacity-40 disabled:cursor-not-allowed",
                            ].join(" ")}
                        >
                            Next stop →
                        </button>
                    </footer>
                </div>
            </section>
        </div>
    );
}