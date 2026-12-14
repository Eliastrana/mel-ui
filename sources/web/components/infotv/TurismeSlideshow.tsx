// components/infotv/TurismeSlideshow.tsx
"use client";

import React, { useEffect, useState } from "react";
import type { LocationCardData } from "@/components/lokasjoner/types";
import Image from "next/image";
import Link from "next/link";

const VISIBLE_COUNT = 3;
const SLIDE_DURATION_MS = 20000; // 20 sek per "side" med 3 steder

type Props = {
  locations: LocationCardData[];
};

const TurismeSlideshow: React.FC<Props> = ({ locations }) => {
  const [startIndex, setStartIndex] = useState(0);

  const showAll = !locations || locations.length <= VISIBLE_COUNT;

  useEffect(() => {
    if (!locations || showAll || locations.length === 0) return;

    const id = setInterval(() => {
      setStartIndex((prev) => (prev + VISIBLE_COUNT) % locations.length);
    }, SLIDE_DURATION_MS);

    return () => clearInterval(id);
  }, [locations, showAll]);

  if (!locations || locations.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-neutral-400">
        Ingen steder tilgjengelig.
      </div>
    );
  }

  const visible = showAll
    ? locations
    : Array.from({ length: VISIBLE_COUNT }, (_, i) => {
        const idx = (startIndex + i) % locations.length;
        return locations[idx];
      });

  return (
    <div className="flex h-full w-full flex-row gap-4">
      {visible.map((location) => {
        const href = location.slug ? `/lokasjoner/${location.slug}` : null;

        const CardInner = (
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white text-neutral-900 shadow-md dark:bg-[#121212] dark:text-white">
            {/* Bilde på toppen */}
            <div className="relative w-full h-28 md:h-60">
              <Image
                src={location.imageUrl ?? "/placeholder.png"}
                alt={location.title || "Location image"}
                fill
                className="object-cover"
              />
            </div>

            {/* Innhold */}
            <div className="flex flex-1 flex-col justify-between p-3">
              <div>
                <h3 className="cursor-pointer text-base md:text-lg font-semibold leading-tight hover:underline line-clamp-2">
                  {location.title}
                </h3>

                {location.description && (
                  <p className="mt-2 line-clamp-3 text-xs md:text-sm">
                    {location.description}
                  </p>
                )}
              </div>
            </div>
          </div>
        );

        return (
          <div key={location._id} className="flex min-w-0 flex-1">
            {href ? <Link href={href}>{CardInner}</Link> : CardInner}
          </div>
        );
      })}
    </div>
  );
};

export default TurismeSlideshow;
