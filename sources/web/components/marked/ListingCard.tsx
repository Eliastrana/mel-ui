// components/market/ListingCard.tsx
"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  type Listing,
  type ListingType,
  listingTypeLabel,
  listingCategoryLabel,
} from "@/lib/marketplace";

type ListingCardProps = {
  listing: Listing;
};

export default function ListingCard({ listing }: ListingCardProps) {
  const {
    id,
    tittel,
    beskrivelse,
    pris,
    type,
    kategori,
    bildeUrl,
    eierNavn,
    eierPhotoUrl,
    opprettet,
  } = listing;

  const datoTekst =
    opprettet != null
      ? opprettet.toLocaleDateString("nb-NO", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
      : "Ukjent dato";

  let prisTekst: string;

  if (type === "GI_BORT") {
    prisTekst = "Gis bort";
  } else if (type === "ONSKES_KJOPT") {
    prisTekst = "Ønskes kjøpt";
  } else if (typeof pris === "number") {
    prisTekst = pris.toLocaleString("nb-NO", {
      style: "currency",
      currency: "NOK",
      maximumFractionDigits: 0,
    });
  } else {
    prisTekst = "Pris etter avtale";
  }

  // Initialer ala Comments-komponenten
  const trimmedName = eierNavn.trim();
  const nameParts = trimmedName.split(/\s+/);
  const initials = (
    (nameParts[0]?.[0] ?? "U") + (nameParts[1]?.[0] ?? "")
  ).toUpperCase();

  return (
    <Link href={`/marked/${id}`} className="block h-full">
      <article className="flex h-full flex-col overflow-hidden rounded-[22px] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:bg-[#0f2f2d]">
        <div className="relative h-48 w-full">
          <Image
            src={bildeUrl}
            alt={tittel}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center rounded-full bg-[#d9ece4] px-2.5 py-1 text-xs font-bold text-[#0e6b63] dark:bg-[#153a37] dark:text-[#7cc4b6]">
              {listingTypeLabel[type]}
            </span>
            <span className="text-xs text-[#5e726e] dark:text-neutral-400">
              {listingCategoryLabel[kategori]}
            </span>
            <span className="ml-auto text-xs text-[#5e726e] dark:text-neutral-400">
              {datoTekst}
            </span>
          </div>

          <div>
            <h2 className="mb-1 line-clamp-2 text-xl font-bold leading-snug tracking-tight">
              {tittel}
            </h2>
            <p className="line-clamp-3 text-sm text-[#5e726e] dark:text-neutral-300">
              {beskrivelse}
            </p>
          </div>

          <div className="mt-auto flex items-center justify-between pt-2 text-sm">
            {/* Selger-profil ala Comments */}
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-full ring-1 ring-gray-300 dark:ring-gray-600">
                {eierPhotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={eierPhotoUrl}
                    alt={eierNavn}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-gray-200 text-xs font-semibold dark:bg-gray-700">
                    {initials}
                  </span>
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] text-gray-500">Selger</span>
                <span className="text-sm font-medium">{eierNavn}</span>
              </div>
            </div>

            {/* Pris */}
            <div className="text-right">
              <span className="text-base font-bold">{prisTekst}</span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}
