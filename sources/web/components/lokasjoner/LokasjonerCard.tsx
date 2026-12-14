"use client";

import Image from "next/image";
import Link from "next/link";
import Tag from "@/components/ui/Tag";
import { LocationCardData } from "@/components/lokasjoner/types";
import Button from "@/design-system/ui/Button";

export default function LocationCard({
                                         location,
                                         showContact = true,
                                         imageHeightClass = "h-64 sm:h-80 lg:h-96",
                                     }: {
    location: LocationCardData;
    showContact?: boolean;
    imageHeightClass?: string;
}) {
    const href = location.slug ? `/lokasjoner/${location.slug}` : null;

    const hasContactDetails =
        !!(location.contactPerson || location.phone || location.email || location.address);

    const hasLink = !!location.link;

    return (
        <article className="dark:bg-[#0f2f2d] bg-white rounded-lg border border-neutral-100 dark:border-neutral-900  overflow-hidden flex flex-col h-full">
            <div className={`relative w-full ${imageHeightClass}`}>
                {href ? (
                    <Link href={href} aria-label={location.title ?? "Åpne lokasjon"}>
                        <Image
                            src={location.imageUrl ?? "/placeholder.png"}
                            alt={location.title || "Location Image"}
                            fill
                            className="object-cover"
                            sizes="100vw"
                        />
                    </Link>
                ) : (
                    <Image
                        src={location.imageUrl ?? "/placeholder.png"}
                        alt={location.title || "Location Image"}
                        fill
                        className="object-cover"
                        sizes="100vw"
                    />
                )}
            </div>

            {/* Content wrapper stretches; kontakt-box pushes to bottom via mt-auto */}
            <div className="p-4 md:p-6 flex-1 flex flex-col gap-5">
                <div className="min-w-0 flex flex-col">
                    {href ? (
                        <Link href={href} className="inline-block min-w-0">
                            <h3 className="text-2xl md:text-3xl font-semibold hover:underline cursor-pointer break-words">
                                {location.title}
                            </h3>
                        </Link>
                    ) : (
                        <h3 className="text-2xl md:text-3xl font-semibold break-words">
                            {location.title}
                        </h3>
                    )}

                    {location.kategori?.title && (
                        <Tag className="mt-2 w-fit">{location.kategori.title}</Tag>
                    )}

                    {location.description && (
                        <p className="mt-2 text-base md:text-[15px]">
                            {location.description}
                        </p>
                    )}
                </div>


                {showContact && (hasContactDetails || hasLink) && (
                    <>
                        {/* Vis kontakt-boksen kun hvis det finnes kontakt-detaljer */}
                        {hasContactDetails && (
                            <aside className="mt-auto p-4 bg-gray-100 md:flex items-start justify-between gap-4 rounded-md shadow-inner dark:bg-[#153a37]">
                                <div>
                                    {location.contactPerson && (
                                        <p className="font-semibold mt-2">{location.contactPerson}</p>
                                    )}

                                    <div className="text-sm mt-2 space-y-2">
                                        {location.phone && (
                                            <div className="flex gap-2 min-w-0">
                                                <span className="shrink-0">📱:</span>
                                                <a
                                                    href={`tel:${location.phone}`}
                                                    className="hover:underline break-all"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {location.phone}
                                                </a>
                                            </div>
                                        )}

                                        {location.email && (
                                            <div className="flex gap-2 min-w-0">
                                                <span className="shrink-0">✉️:</span>
                                                <a
                                                    href={`mailto:${location.email}`}
                                                    className="hover:underline break-all"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {location.email}
                                                </a>
                                            </div>
                                        )}
                                    </div>

                                    {location.address && <p className="mt-2 break-words">{location.address}</p>}
                                </div>

                                {hasLink && (
                                    <Button
                                        variant="primary"
                                        className="self-end mt-4 md:mt-0"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            window.open(location.link!, "_blank", "noopener,noreferrer");
                                        }}
                                    >
                                        Besøk nettside
                                    </Button>
                                )}
                            </aside>
                        )}

                        {/* Hvis det BARE er link (ingen kontakt-detaljer), vis kun knappen uten boks */}
                        {!hasContactDetails && hasLink && (
                            <div className="mt-auto">
                                <Button
                                    variant="primary"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        window.open(location.link!, "_blank", "noopener,noreferrer");
                                    }}
                                >
                                    Besøk nettside
                                </Button>
                            </div>
                        )}
                    </>
                )}

            </div>
        </article>
    );
}
