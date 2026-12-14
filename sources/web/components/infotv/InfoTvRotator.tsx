// components/InfoTvRotator.tsx
"use client";

import React, { useEffect, useState } from "react";
import OsMap from "@/app/ferga/OsMap";
import type { Nyhet } from "@/types/sanity";
import type { LocationCardData } from "@/components/lokasjoner/types";

import NewsSlideshow from "@/components/infotv/NewsSlideshow";
import TurismeSlideshow from "@/components/infotv/TurismeSlideshow";
import MarketSlideshow from "@/components/infotv/MarketSlideshow";

type Props = {
  nyheter: Nyhet[];
  locations: LocationCardData[];
  error: string | null;
};

const SLIDE_DURATION_MS = 30000; // 30 sek per “slide”

const InfoTvRotator: React.FC<Props> = ({ nyheter, locations, error }) => {
  const [index, setIndex] = useState(0);

  const [now, setNow] = useState(
    new Date().toLocaleString("nb-NO", {
      timeZone: "Europe/Oslo",
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
    }),
  );

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % 4);
    }, SLIDE_DURATION_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setNow(
        new Date().toLocaleString("nb-NO", {
          timeZone: "Europe/Oslo",
          hour: "2-digit",
          minute: "2-digit",
          day: "2-digit",
          month: "2-digit",
        }),
      );
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="h-full w-full flex flex-col bg-black text-white">
      {/* TOPP-LINJE */}
      <header className="px-8 py-4 flex justify-between items-baseline">
        <h1 className="text-4xl font-bold tracking-tight">
          {index === 0 && "Hvor er ferga OS?"}
          {index === 1 && "Nyheter"}
          {index === 2 && "Marked"}
          {index === 3 && "Turisme"}
        </h1>
        <p className="text-sm text-neutral-400">{now}</p>
      </header>

      {/* HOVEDINNHOLD */}
      <div className="flex-1 px-8 pb-8">
        <div className="h-full w-full rounded-3xl bg-neutral-900 overflow-hidden">
          {index === 0 && (
            <div className="h-full w-full flex flex-col">
              <div className="flex-1 min-h-0">
                <OsMap variant="card" />
              </div>
              <div className="p-4 text-xs text-neutral-400">
                Data levert av BarentsWatch
              </div>
            </div>
          )}

          {index === 1 && (
            <div className="h-full w-full p-6 overflow-hidden">
              {error ? (
                <p className="text-red-400 text-xl">
                  Klarte ikke å hente nyheter: {error}
                </p>
              ) : (
                <div className="h-full overflow-hidden">
                  <NewsSlideshow nyheter={nyheter} />
                </div>
              )}
            </div>
          )}

          {index === 2 && (
            <div className="h-full w-full p-6 overflow-hidden">
              <div className="h-full overflow-hidden">
                <MarketSlideshow />
              </div>
            </div>
          )}

          {index === 3 && (
            <div className="h-full w-full p-6 overflow-hidden">
              <div className="h-full overflow-hidden">
                <TurismeSlideshow locations={locations} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* PAGER */}
      <footer className="px-8 pb-4 flex justify-center gap-2">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-2 w-10 rounded-full transition ${i === index ? "bg-white" : "bg-neutral-600"}`}
          />
        ))}
      </footer>
    </div>
  );
};

export default InfoTvRotator;
