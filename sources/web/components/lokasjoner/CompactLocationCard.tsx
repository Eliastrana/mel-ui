"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import Tag from "@/components/ui/Tag";
import Button from "@/design-system/ui/Button";
import { LocationCardData } from "@/components/lokasjoner/types";

function cleanPhone(phone?: string | null) {
    if (!phone) return "";
    return phone.replace(/\s+/g, "");
}

export default function CompactLocationCard({
                                                location,
                                                showContact = true,
                                            }: {
    location: LocationCardData;
    showContact?: boolean;
}) {
    const href = location.slug ? `/lokasjoner/${location.slug}` : null;

    const phone = location.phone ? cleanPhone(location.phone) : null;
    const email = location.email ?? null;
    const address = location.address ?? null;
    const contactPerson = location.contactPerson ?? null;
    const link = location.link ?? null;

    const hasAnyContact = !!(phone || email || address || contactPerson || link);

    return (
        <article className="group rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-[#0f2f2d]/50 backdrop-blur overflow-hidden">
            <div className="flex gap-3 p-3">
                {/* Thumb */}
                <div className="relative h-20 w-20 shrink-0 rounded-xl overflow-hidden border border-neutral-200/70 dark:border-neutral-800/70">
                    {href ? (
                        <Link href={href} aria-label={location.title ?? "Åpne lokasjon"}>
                            <Image
                                src={location.imageUrl ?? "/placeholder.png"}
                                alt={location.title || "Location"}
                                fill
                                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                sizes="80px"
                            />
                        </Link>
                    ) : (
                        <Image
                            src={location.imageUrl ?? "/placeholder.png"}
                            alt={location.title || "Location"}
                            fill
                            className="object-cover"
                            sizes="80px"
                        />
                    )}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                    <div className="flex flex-col md:flex-row items-start justify-between gap-2">
                        <div className="min-w-0">
                            {href ? (
                                <Link href={href} className="min-w-0 inline-block">
                                    <h3 className="text-base font-semibold leading-snug hover:underline truncate">
                                        {location.title}
                                    </h3>
                                </Link>
                            ) : (
                                <h3 className="text-base font-semibold leading-snug truncate">
                                    {location.title}
                                </h3>
                            )}

                            <div className="mt-1 flex flex-wrap items-center gap-2">
                                {location.kategori?.title ? (
                                    <Tag className="text-xs">{location.kategori.title}</Tag>
                                ) : null}

                                {address ? (
                                    <span className="text-xs text-neutral-600 dark:text-neutral-300 truncate">
                    {address}
                  </span>
                                ) : null}
                            </div>
                        </div>

                        {/* Primary action */}
                        {link ? (
                            <Button
                                variant="primary"
                                className="h-9 px-3 text-xs"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    window.open(link, "_blank", "noopener,noreferrer");
                                }}
                            >
                                Learn more
                            </Button>
                        ) : null}
                    </div>

                    {/* Description (tight) */}
                    {location.description ? (
                        <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-200 line-clamp-2">
                            {location.description}
                        </p>
                    ) : null}

                    {/* Contact row (tight) */}
                    {showContact && hasAnyContact ? (
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 dark:text-neutral-300">
                            {contactPerson ? (
                                <span className="font-medium text-neutral-800 dark:text-neutral-100 truncate max-w-[220px]">
                  {contactPerson}
                </span>
                            ) : null}

                            {phone ? (
                                <a
                                    href={`tel:${phone}`}
                                    className="hover:underline"
                                    onClick={(e) => e.stopPropagation()}
                                    title={location.phone ?? undefined}
                                >
                                    📱 {location.phone}
                                </a>
                            ) : null}

                            {email ? (
                                <a
                                    href={`mailto:${email}`}
                                    className="hover:underline truncate max-w-[220px]"
                                    onClick={(e) => e.stopPropagation()}
                                    title={email}
                                >
                                    ✉️ {email}
                                </a>
                            ) : null}

                            {/* If no external link button, show a tiny link chip */}
                            {!link && location.link ? (
                                <button
                                    className="hover:underline"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        window.open(location.link!, "_blank", "noopener,noreferrer");
                                    }}
                                >
                                    🔗 Nettside
                                </button>
                            ) : null}
                        </div>
                    ) : null}
                </div>
            </div>
        </article>
    );
}