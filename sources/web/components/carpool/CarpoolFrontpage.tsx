"use client";

import Image from "next/image";
import Link from "next/link";

type CarpoolFrontpageProps = {
    ctaHref?: string;
};

export default function CarpoolFrontpage({
                                             ctaHref = "/carpool",
                                         }: CarpoolFrontpageProps) {
    return (
        <main className="dark:bg-neutral-950">
            <section className="mx-auto max-w-6xl">
                <div className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-neutral-900">
                    {/* Background */}
                    <div className="absolute inset-0">
                        <Image
                            src="/images/DSCF5288.jpeg"
                            alt="Carpool"
                            fill
                            priority
                            className="object-cover"
                        />
                        {/* darken + soft highlights */}
                        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/35 to-black/10" />
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.25),transparent_55%)]" />
                    </div>

                    {/* Content */}
                    <div className="relative px-4 py-4">
                        <div className="max-w-2xl">
                            {/* Glass card for readability */}
                            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md sm:p-8 md:w-96">
                                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/20">
                  <span className="material-symbols-outlined text-sm">
                    directions_car
                  </span>
                                    Samkjøring gjort enkelt
                                </div>

                                <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                                    Finn turer. Fyll plasser. Del reisen.
                                </h1>

                                <p className="mt-4 text-base !text-white/85  sm:text-lg">
                                    Lag en tur på sekunder, få oversikt over ledige plasser, og la
                                    folk melde seg på.
                                </p>

                                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                                    <Link
                                        href={ctaHref}
                                        className="inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                                    >
                                        Se turer nå
                                        <span className="material-symbols-outlined text-base">
                      arrow_forward
                    </span>
                                    </Link>

                                </div>

                                {/* Benefit pills */}
                                <div className="mt-8 grid grid-cols-1 gap-3">
                                    <BenefitPill
                                        icon="schedule"
                                        title="Rask opprettelse"
                                        text="Fra–til, dato og plasser."
                                    />
                                    <BenefitPill
                                        icon="groups"
                                        title="Full kontroll"
                                        text="Se påmeldte og seter igjen."
                                    />
                                    <BenefitPill
                                        icon="verified"
                                        title="Trygt og ryddig"
                                        text="Tydelig sjåfør og info."
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Bottom fade so hero feels grounded on light bg */}
                    </div>
                </div>
            </section>
        </main>
    );
}

function BenefitPill({
                         icon,
                         title,
                         text,
                     }: {
    icon: string;
    title: string;
    text: string;
}) {
    return (
        <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-white backdrop-blur ring-1 ring-white/10">
            <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-base">{icon}</span>
                <div className="text-sm font-semibold">{title}</div>
            </div>
            <div className="mt-1 text-xs text-white/80">{text}</div>
        </div>
    );
}
