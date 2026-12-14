// components/reiseguide/ReiseguideAd.tsx
"use client";

import { useMemo } from "react";
import Tag from "@/components/ui/Tag";
import Button from "@/design-system/ui/Button";

type Props = {
    /** Optional: highlight a specific guide */
    title?: string;
    /** Optional: short teaser */
    description?: string;
    /** Where the CTA should go */
    href?: string;
    /** Optional: show a "Today" label like your quiz ad */
    showTodayLabel?: boolean;
};

function osloTodayLabel(d = new Date()) {
    return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Oslo",
        weekday: "long",
        day: "numeric",
        month: "long",
    }).format(d);
}

export default function Arsrapportad({
                                         title = "Les årets årsmelding — Hva har skjedd på Meløya i fjor?",
                                         description = "Årsmelding for Meløy Grendeutvalg 2025/2026 med styresammensetning, møteaktivitet, arrangementer, pågående arbeid, høringsinnspill, arbeidsgrupper, frivillighet og økonomi.",
                                         href = "/arsrapport/arsrapport-2025-mgu",
                                         showTodayLabel = false,
                                     }: Props) {
    const todayLabel = useMemo(() => osloTodayLabel(), []);

    return (
        <section className="mx-auto max-w-4xl">
            <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
                    {/* Left */}
                    <div className="min-w-0 flex-1">
                        <div className="mb-3 flex items-center gap-2">
                            <Tag>Årsmelding</Tag>
                            {showTodayLabel ? (
                                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {todayLabel}
                </span>
                            ) : null}
                        </div>

                        <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-50 md:text-2xl">
                            {title}
                        </h2>

                        <p className="mt-2 max-w-2xl text-sm text-neutral-700 dark:text-neutral-300">
                            {description}
                        </p>


                        <div className="mt-5">
                            <Button href={href} variant="primary" size="md" className="mr-3 mb-3">
                                Les årsmelding
                            </Button>
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}