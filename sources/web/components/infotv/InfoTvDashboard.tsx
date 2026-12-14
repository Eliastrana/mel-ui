// components/infotv/InfoTvDashboard.tsx
"use client";

import { useEffect, useState } from "react";
import OsMap from "@/app/ferga/OsMap";
import type { Nyhet } from "@/types/sanity";
import type { LocationCardData } from "@/components/lokasjoner/types";

import NewsSlideshow from "@/components/infotv/NewsSlideshow";
import TurismeSlideshow from "@/components/infotv/TurismeSlideshow";
import MarketSlideshow from "@/components/infotv/MarketSlideshow";

type Props = {
  nyheter: Nyhet[];
  locations: LocationCardData[];
};

const InfoTvDashboard: React.FC<Props> = ({ nyheter, locations }) => {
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
    <div className="flex h-full w-full flex-col p-4">
      <div className="grid h-full w-full grid-cols-3 grid-rows-2 gap-4 px-4 pb-4">
        {/* Nyheter */}
        <section className="col-span-2 row-span-1 rounded-3xl dark:bg-neutral-900 p-4 flex flex-col overflow-hidden">
          <h2 className="mb-2 text-xl font-semibold">Nyheter</h2>
          <div className="flex-1 overflow-hidden">
            <NewsSlideshow nyheter={nyheter} />
          </div>
        </section>

        {/* Ferga */}
        <section className="col-span-1 row-span-1 rounded-3xl dark:bg-neutral-900 p-4 flex flex-col overflow-hidden">
          <h2 className="mb-2 text-xl font-semibold">Hvor er ferga OS?</h2>
          <div className="flex-1 min-h-0 overflow-hidden rounded-2xl">
            <OsMap variant="card" />
          </div>
          <p className="mt-2 text-xs text-neutral-400">
            Data levert av BarentsWatch
          </p>
        </section>

        {/* Turisme */}
        <section className="col-span-2 row-span-1 rounded-3xl dark:bg-neutral-900 p-4 flex flex-col overflow-hidden">
          <h2 className="mb-2 text-xl font-semibold">Turisme</h2>
          <div className="flex-1 overflow-hidden">
            <TurismeSlideshow locations={locations} />
          </div>
        </section>

        {/* Marked */}
        <section className="col-span-1 row-span-1 rounded-3xl dark:bg-neutral-900 p-4 flex flex-col overflow-hidden">
          <h2 className="mb-2 text-xl font-semibold">Marked</h2>
          <div className="flex-1 overflow-hidden">
            <MarketSlideshow />
          </div>
        </section>
      </div>
    </div>
  );
};

export default InfoTvDashboard;
