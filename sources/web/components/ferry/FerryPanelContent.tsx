"use client";

import { useState } from "react";
import {
  transportRoutes,
  transportTime,
  TRANSPORT_TIME_ZONE,
  type TransportMode,
} from "@/lib/transport";
import { RouteDepartures } from "@/components/ferry/FerrySchedule";
import { useTransportSchedule } from "@/components/ferry/useTransportSchedule";

const MODES: { value: TransportMode; label: string }[] = [
  { value: "boat", label: "Hurtigbåt" },
  { value: "ferry", label: "Ferga" },
  { value: "bus", label: "Buss" },
];

const FERRY_ENDS = ["Ørnes", "Vassdalsvik"] as const;

/** Departures for the ferry map page: a mode switch, the routes of that mode and where the times come from. */
export default function FerryPanelContent() {
  const { schedule, now, unavailable, retry } = useTransportSchedule();
  const [mode, setMode] = useState<TransportMode>("ferry");
  const [ferryEnd, setFerryEnd] = useState<(typeof FERRY_ENDS)[number]>("Ørnes");

  const routes = transportRoutes.filter(
    (route) =>
      route.mode === mode &&
      (mode !== "ferry" || route.from === ferryEnd || route.to === ferryEnd),
  );

  return (
    <div className="px-5 pb-6">
      <div
        role="tablist"
        aria-label="Velg transportmiddel"
        className="flex rounded-full bg-neutral-100 p-1 dark:bg-neutral-800"
      >
        {MODES.map((m) => {
          const active = m.value === mode;
          return (
            <button
              key={m.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(m.value)}
              className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-950 dark:text-neutral-50"
                  : "text-neutral-600 dark:text-neutral-400"
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {mode === "ferry" && (
        <div className="mt-3 flex gap-2" role="group" aria-label="Velg fergestrekning">
          {FERRY_ENDS.map((end) => (
            <button
              key={end}
              type="button"
              aria-pressed={ferryEnd === end}
              onClick={() => setFerryEnd(end)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                ferryEnd === end
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-600 dark:text-white"
                  : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
              }`}
            >
              {end}
            </button>
          ))}
        </div>
      )}

      {schedule && now ? (
        routes.map((route) => (
          <RouteDepartures key={route.id} route={route} schedule={schedule} now={now} />
        ))
      ) : (
        <p className="mt-4 rounded-lg bg-neutral-100 p-5 text-sm dark:bg-neutral-800">
          {unavailable ? (
            <>
              Rutetidene er midlertidig utilgjengelige.{" "}
              <button type="button" className="underline" onClick={retry}>
                Prøv igjen
              </button>
            </>
          ) : (
            "Henter rutetider …"
          )}
        </p>
      )}

      <p className="mt-5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
        {schedule && now
          ? `${new Intl.DateTimeFormat("nb-NO", {
              timeZone: TRANSPORT_TIME_ZONE,
              weekday: "long",
              day: "numeric",
              month: "long",
            }).format(new Date(now))} · Sist hentet kl. ${transportTime(schedule.fetchedAt)}. `
          : ""}
        Rutetider fra{" "}
        <a href="https://entur.no" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline dark:text-blue-300">
          Entur
        </a>
        , sanntid vises når den er tilgjengelig. Se{" "}
        <a href="https://www.reisnordland.no/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline dark:text-blue-300">
          Reis Nordland
        </a>{" "}
        for trafikkmeldinger. Posisjoner fra BarentsWatch.
      </p>
    </div>
  );
}
