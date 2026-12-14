"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { useTransportSchedule } from "@/components/ferry/useTransportSchedule";
import {
  transportDate,
  transportTime,
  transportRoutes,
  TRANSPORT_TIME_ZONE,
  type Departure,
  type TransportRoute,
  type TransportSchedule,
} from "@/lib/transport";

function DepartureTime({
  departure,
  now,
  note,
}: {
  departure: Departure;
  now: number;
  note?: { id: string; number: number };
}) {
  const past = Date.parse(departure.expectedDepartureTime) <= now;
  const delayed =
    transportTime(departure.aimedDepartureTime) !==
    transportTime(departure.expectedDepartureTime);
  const timeSlot = (
    <span
      className={`inline-block rounded-lg px-2 py-1 ${
        departure.cancelled
          ? "bg-red-100 text-red-900"
          : past
            ? "bg-gray-300 text-neutral-950"
            : "bg-[#d9ece4] text-neutral-950"
      }`}
    >
      {delayed && !departure.cancelled && (
        <span className="mr-1 line-through" aria-label="Opprinnelig avgang">
          {transportTime(departure.aimedDepartureTime)}
        </span>
      )}
      <time
        dateTime={departure.expectedDepartureTime}
        className={past || departure.cancelled ? "line-through" : ""}
      >
        {transportTime(departure.expectedDepartureTime)}
      </time>
      {departure.cancelled
        ? " · Innstilt"
        : departure.realtime && (
            <span
              className="relative ml-2 inline-flex h-2 w-2 align-middle"
              role="img"
              aria-label="Sanntid"
              title="Sanntid"
            >
              <span
                aria-hidden="true"
                className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75 motion-safe:animate-ping"
              />
              <span
                aria-hidden="true"
                className="relative inline-flex h-2 w-2 rounded-full bg-emerald-700"
              />
            </span>
          )}
      {departure.requestStop && !departure.cancelled && " · På bestilling"}
      {note && (
        <span
          aria-hidden="true"
          className="ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-700 text-xs font-semibold text-white"
        >
          {note.number}
        </span>
      )}
    </span>
  );
  return (
    <li className="text-sm">
      {note ? (
        <a
          href={`#${note.id}`}
          onClick={() => {
            const details = document
              .getElementById(note.id)
              ?.closest("details");
            if (details) details.open = true;
          }}
          aria-label={`Se merknad ${note.number} for avgangen klokken ${transportTime(departure.expectedDepartureTime)}`}
          className="inline-block rounded-lg hover:ring-2 hover:ring-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          {timeSlot}
        </a>
      ) : (
        timeSlot
      )}
    </li>
  );
}

export function RouteDepartures({
  route,
  schedule,
  now,
}: {
  route: TransportRoute;
  schedule: TransportSchedule;
  now: number;
}) {
  const notesId = useId();
  const departures = schedule.routes[route.id] ?? [];
  const today = departures.filter(
    (item) => transportDate(item.expectedDepartureTime) === schedule.today,
  );
  const tomorrow = departures.filter(
    (item) => transportDate(item.expectedDepartureTime) === schedule.tomorrow,
  );
  const firstTomorrow = tomorrow.find((item) => !item.cancelled);
  const departuresWithNotes = [
    ...today,
    ...(firstTomorrow ? [firstTomorrow] : []),
  ].filter((departure) => departure.notices.length > 0);
  const noteReferences = new Map(
    departuresWithNotes.map((departure, index) => [
      departure.id,
      { id: `${notesId}-note-${index + 1}`, number: index + 1 },
    ]),
  );
  return (
    <div className="dark:bg-[#153a37] p-4 shadow-inner bg-neutral-100 rounded-lg mt-4">
      <h3 className="text-xl mb-3">Til {route.to}</h3>
      <p className="text-sm text-gray-500 dark:text-gray-300 mb-2">
        Fra {route.from}
        {route.from === "Meløya" ? " (Meløysund kai)" : ""}
      </p>
      {today.length ? (
        <ul
          className="flex gap-2 flex-wrap"
          aria-label={`Avganger fra ${route.from} til ${route.to} i dag`}
        >
          {today.map((departure) => (
            <DepartureTime
              key={departure.id}
              departure={departure}
              now={now}
              note={noteReferences.get(departure.id)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Ingen avganger i dag.
        </p>
      )}
      <div className="mt-4">
        <p className="font-medium text-gray-700 dark:text-gray-300">
          Første avgang i morgen:
        </p>
        {firstTomorrow ? (
          <ul className="mt-2">
            <DepartureTime
              departure={firstTomorrow}
              now={now}
              note={noteReferences.get(firstTomorrow.id)}
            />
          </ul>
        ) : (
          <p className="text-sm mt-2 text-gray-600 dark:text-gray-300">
            {tomorrow.length
              ? "Alle oppførte avganger er innstilt."
              : "Ingen avganger oppført."}
          </p>
        )}
      </div>
      {departuresWithNotes.length > 0 && (
        <details
          aria-labelledby={`${notesId}-heading`}
          className="group mt-5 border-t border-neutral-300 pt-4 dark:border-neutral-700"
        >
          <summary
            id={`${notesId}-heading`}
            className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-md py-1 font-semibold text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-neutral-100 [&::-webkit-details-marker]:hidden"
          >
            <span>Merknader til avganger ({departuresWithNotes.length})</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
            >
              <path
                d="m6 9 6 6 6-6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </summary>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Trykk på et klokkeslett med nummer for å se merknaden. Noen
            merknader gjelder andre deler av samme tur.
          </p>
          <ol className="mt-3 space-y-3">
            {departuresWithNotes.map((departure) => {
              const reference = noteReferences.get(departure.id)!;
              const day =
                transportDate(departure.expectedDepartureTime) ===
                schedule.tomorrow
                  ? "I morgen"
                  : "I dag";
              return (
                <li
                  key={departure.id}
                  id={reference.id}
                  tabIndex={-1}
                  className="scroll-mt-24 rounded-lg border border-sky-100 bg-white p-3 text-sm target:ring-2 target:ring-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-neutral-700 dark:bg-neutral-900"
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-700 text-xs font-semibold text-white"
                    >
                      {reference.number}
                    </span>
                    <h5 className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {day} kl.{" "}
                      <time dateTime={departure.expectedDepartureTime}>
                        {transportTime(departure.expectedDepartureTime)}
                      </time>
                    </h5>
                  </div>
                  <ul className="mt-2 space-y-2 pl-7 leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {departure.notices.map((notice) => (
                      <li key={notice}>{notice}</li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
        </details>
      )}
    </div>
  );
}

export default function BoatSchedule() {
  const {
    schedule: usableSchedule,
    now,
    unavailable,
    retry: retrySchedule,
  } = useTransportSchedule();
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [currentIndex, setCurrentIndex] = useState(1);
  const [fergaRoute, setFergaRoute] = useState<"Ørnes" | "Vassdalsvik">(
    "Ørnes",
  );

  const sections = (["boat", "ferry", "bus"] as const).map((mode) => {
    const routes = transportRoutes.filter(
      (route) =>
        route.mode === mode &&
        (mode !== "ferry" ||
          route.from === fergaRoute ||
          route.to === fergaRoute),
    );
    const title =
      mode === "boat" ? "Hurtigbåten" : mode === "ferry" ? "Ferga" : "Bussen";
    return (
      <section
        key={mode}
        className="bg-white dark:bg-[#0f2f2d] p-4 rounded-lg min-w-0"
      >
        <h2 className="md:text-3xl text-2xl font-semibold">{title}</h2>
        {mode === "ferry" && (
          <div
            className="flex gap-2 mt-3"
            role="group"
            aria-label="Velg fergestrekning"
          >
            {(["Ørnes", "Vassdalsvik"] as const).map((destination) => (
              <button
                key={destination}
                type="button"
                aria-pressed={fergaRoute === destination}
                onClick={() => setFergaRoute(destination)}
                className={`rounded-full px-3 py-1 text-sm ${
                  fergaRoute === destination
                    ? "bg-[#d9ece4] text-neutral-950"
                    : "bg-neutral-100 dark:bg-neutral-800"
                }`}
              >
                {destination}
              </button>
            ))}
          </div>
        )}
        {usableSchedule && now ? (
          routes.map((route) => (
            <RouteDepartures
              key={route.id}
              route={route}
              schedule={usableSchedule}
              now={now}
            />
          ))
        ) : (
          <p className="mt-4 rounded-lg bg-neutral-100 dark:bg-[#153a37] p-6 text-sm">
            {unavailable
              ? "Rutetidene er midlertidig utilgjengelige."
              : "Henter rutetider …"}
          </p>
        )}
      </section>
    );
  });

  function handleTouchEnd() {
    if (touchStart === null || touchEnd === null) return;
    const distance = touchStart - touchEnd;
    if (distance > 50) setCurrentIndex((previous) => Math.min(previous + 1, 2));
    else if (distance < -50)
      setCurrentIndex((previous) => Math.max(previous - 1, 0));
    setTouchStart(null);
    setTouchEnd(null);
  }

  return (
    <div className="p-4">
      <h1 className="md:text-6xl text-4xl text-left mb-4 md:mb-8">
        Kommunikasjon
      </h1>
      <Link
        href="/ferga"
        className="text-white inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-400 via-cyan-500 to-blue-700 px-5 py-2 text-lg font-semibold shadow-lg shadow-sky-500/40 ring-1 ring-sky-300/60 transition hover:scale-105"
      >
        Hvor er ferga?
      </Link>
      <p className="mt-4 text-sm text-gray-700 dark:text-gray-300">
        Rutetider fra{" "}
        <a
          href="https://entur.no"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 hover:underline"
        >
          Entur
        </a>
        , oppdateres hvert minutt. Sanntid vises når den er tilgjengelig. Øvrige
        tider er planlagte avganger.
      </p>
      <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
        Se{" "}
        <a
          href="https://www.reisnordland.no/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 hover:underline"
        >
          Reis Nordland
        </a>{" "}
        for trafikkmeldinger og bestilling av anløp.
      </p>
      <div
        aria-live="polite"
        className="my-4 text-sm text-gray-700 dark:text-gray-300"
      >
        {unavailable ? (
          <p role="alert">
            Kunne ikke hente oppdaterte rutetider. Sjekk Reis Nordland før du
            reiser.{" "}
            <button
              type="button"
              className="underline"
              onClick={retrySchedule}
            >
              Prøv igjen
            </button>
          </p>
        ) : usableSchedule ? (
          <p>
            {new Intl.DateTimeFormat("nb-NO", {
              timeZone: TRANSPORT_TIME_ZONE,
              weekday: "long",
              day: "numeric",
              month: "long",
            }).format(new Date(now!))}
            {" · Sist hentet kl. "}
            {transportTime(usableSchedule.fetchedAt)}
          </p>
        ) : (
          <p>Henter dagens og morgendagens avganger …</p>
        )}
      </div>
      <div className="hidden md:grid md:grid-cols-3 gap-8">{sections}</div>
      <div className="md:hidden">
        <div
          className="flex justify-around gap-4 p-2 mb-2"
          role="group"
          aria-label="Velg transportmiddel"
        >
          {["Hurtigbåt", "Ferga", "Bussen"].map((label, index) => (
            <button
              key={label}
              type="button"
              onClick={() => setCurrentIndex(index)}
              aria-pressed={currentIndex === index}
              className={`flex-1 text-center py-2 rounded-lg ${
                currentIndex === index
                  ? "dark:bg-white dark:text-black bg-white font-semibold"
                  : "bg-gray-200 dark:bg-[#153a37] text-gray-700 dark:text-gray-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div
          className="relative overflow-hidden w-full"
          onTouchStart={(event) => {
            setTouchStart(event.targetTouches[0].clientX);
            setTouchEnd(null);
          }}
          onTouchMove={(event) => setTouchEnd(event.targetTouches[0].clientX)}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="flex transition-transform duration-300 ease-in-out"
            style={{ transform: `translateX(-${currentIndex * 100}%)` }}
          >
            {sections.map((section, index) => (
              <div
                key={index}
                className="w-full flex-shrink-0"
                inert={index !== currentIndex}
              >
                {section}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
