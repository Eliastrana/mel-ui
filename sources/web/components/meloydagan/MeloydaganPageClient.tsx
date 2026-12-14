"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import AnimatedModal from "@/components/ui/AnimatedModal";
import MeloydaganMap from "@/components/meloydagan/MeloydaganMap";
import RSVPSection from "@/components/util/RSPVSection";
import {
  meloydaganOverviewAccordionDefaults,
  subscribeMeloydaganEditorStatus,
  subscribeMeloydaganEventTypes,
  subscribeMeloydaganEvents,
  subscribeMeloydaganGallery,
  subscribeMeloydaganLocations,
  subscribeMeloydaganMapArea,
  subscribeMeloydaganTips,
  subscribeMeloydaganOverview,
  type MeloydaganEvent,
  type MeloydaganEventType,
  type MeloydaganGalleryItem,
  type MeloydaganLocation,
  type MeloydaganMapArea,
  type MeloydaganOverview,
  type MeloydaganTip,
} from "@/lib/meloydagan";
import Button from "@/design-system/ui/Button";

function formatEventDate(date: string) {
  if (!date) return "Ukjent dato";

  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;

  return new Intl.DateTimeFormat("no-NO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(parsed);
}

function formatProgramEventDateTime(date: string, startTime: string, endTime: string) {
  const readableDate = formatEventDate(date);
  return `${readableDate} · ${startTime}${endTime ? `–${endTime}` : ""}`;
}

function getProgramDisplayDate(event: MeloydaganEvent) {
  if (!event.date || !event.startTime) return event.date;

  const [hoursText, minutesText] = event.startTime.split(":");
  const hours = Number(hoursText);
  const minutes = Number(minutesText);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return event.date;
  }

  const parsed = new Date(`${event.date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return event.date;

  const totalMinutes = hours * 60 + minutes;
  if (totalMinutes > 180) {
    return event.date;
  }

  parsed.setDate(parsed.getDate() - 1);
  return parsed.toISOString().slice(0, 10);
}

function normalizeInstagramHandle(handle: string) {
  return handle.replace(/^@/, "").trim();
}

function renderAutoLinkedText(text: string) {
  const lines = text.split("\n");
  const tokenPattern =
    /(https?:\/\/[^\s]+|(?:\+47\s?)?(?:\d{2}[\s-]?){4}|@[A-Za-z0-9._]{2,30})/g;

  return lines.map((line, lineIndex) => {
    const matches = Array.from(line.matchAll(tokenPattern));
    let lastIndex = 0;

    return (
      <Fragment key={`${lineIndex}-${line}`}>
        {matches.map((match, matchIndex) => {
          const token = match[0];
          const startIndex = match.index ?? 0;
          const before = line.slice(lastIndex, startIndex);
          lastIndex = startIndex + token.length;

          let href = "";
          if (token.startsWith("http://") || token.startsWith("https://")) {
            href = token;
          } else if (token.startsWith("@")) {
            href = `https://instagram.com/${normalizeInstagramHandle(token)}`;
          } else {
            href = `tel:${token.replace(/[^\d+]/g, "")}`;
          }

          return (
            <Fragment key={`${token}-${matchIndex}`}>
              {before}
              <a
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noreferrer" : undefined}
                className="font-medium text-[#023e7d] underline decoration-[#023e7d]/35 underline-offset-4 transition-colors hover:text-[#034d99] dark:text-sky-300 dark:decoration-sky-300/35 dark:hover:text-sky-200"
              >
                {token}
              </a>
            </Fragment>
          );
        })}
        {line.slice(lastIndex)}
        {lineIndex < lines.length - 1 && <br />}
      </Fragment>
    );
  });
}

const STILLEFJERDING_RSVP_OCCURRENCE_ID = "stillefjerding";

export default function MeloydaganPageClient() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<MeloydaganOverview>({
    title: "Stille Fjerding festival",
    description: "Program, steder og oppdateringer for Stille Fjerding festival.",
  });
  const [mapArea, setMapArea] = useState<MeloydaganMapArea | null>(null);
  const [locations, setLocations] = useState<MeloydaganLocation[]>([]);
  const [eventTypes, setEventTypes] = useState<MeloydaganEventType[]>([]);
  const [events, setEvents] = useState<MeloydaganEvent[]>([]);
  const [tips, setTips] = useState<MeloydaganTip[]>([]);
  const [galleryItems, setGalleryItems] = useState<MeloydaganGalleryItem[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string>();
  const [isEditor, setIsEditor] = useState(false);
  const [activeView] = useState<"program" | "attendees">("program");
  const [selectedProgramEvent, setSelectedProgramEvent] =
    useState<MeloydaganEvent | null>(null);
  const [openInfoItem, setOpenInfoItem] = useState<string | null>("Billetter");

  useEffect(() => {
    const unsubscribers = [
      subscribeMeloydaganOverview(setOverview),
      subscribeMeloydaganMapArea(setMapArea),
      subscribeMeloydaganLocations((items) => {
        setLocations(items);
        setSelectedLocationId((current) =>
          current && items.some((item) => item.id === current)
            ? current
            : undefined,
        );
      }),
      subscribeMeloydaganEventTypes(setEventTypes),
      subscribeMeloydaganEvents(setEvents),
      subscribeMeloydaganTips(setTips),
      subscribeMeloydaganGallery(setGalleryItems),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeMeloydaganEditorStatus(user.uid, setIsEditor);
    return () => unsubscribe();
  }, [user]);

  const eventTypeMap = useMemo(
    () => new Map(eventTypes.map((eventType) => [eventType.id, eventType])),
    [eventTypes],
  );

  const locationMap = useMemo(
    () => new Map(locations.map((location) => [location.id, location])),
    [locations],
  );

  const eventsByDate = useMemo(() => {
    const grouped = new Map<string, MeloydaganEvent[]>();

    events.forEach((event) => {
      const displayDate = getProgramDisplayDate(event);
      const existing = grouped.get(displayDate) ?? [];
      existing.push(event);
      grouped.set(displayDate, existing);
    });

    return Array.from(grouped.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [events]);

  const infoItems = useMemo(
    () => [
      {
        title: "Billetter",
        body:
          overview.accordionTickets?.trim() ||
          meloydaganOverviewAccordionDefaults.tickets,
      },
      {
        title: "Camp",
        body:
          overview.accordionCamp?.trim() ||
          meloydaganOverviewAccordionDefaults.camp,
      },
      {
        title: "Servering",
        body:
          overview.accordionServing?.trim() ||
          meloydaganOverviewAccordionDefaults.serving,
      },
      {
        title: "Transport",
        body:
          overview.accordionTransport?.trim() ||
          meloydaganOverviewAccordionDefaults.transport,
      },
    ],
    [
      overview.accordionCamp,
      overview.accordionServing,
      overview.accordionTickets,
      overview.accordionTransport,
    ],
  );

  const canEdit = Boolean(user && isEditor);
  const selectedProgramEventType = selectedProgramEvent
    ? eventTypeMap.get(selectedProgramEvent.eventTypeId) ?? null
    : null;
  const selectedProgramLocation = selectedProgramEvent?.locationId
    ? locationMap.get(selectedProgramEvent.locationId) ?? null
    : null;
  const selectedProgramPlaceLabel = selectedProgramEvent
    ? selectedProgramLocation?.title ||
      selectedProgramEvent.venueLabel ||
      "Sted kommer"
    : "";

  const subscribeToProgramCalendar = () => {
    if (typeof window === "undefined") return;

    const feedUrl = `${window.location.origin}/stillefjerding/program-feed`;
    const shouldUseHttpsFallback =
      window.location.protocol !== "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    window.location.href = shouldUseHttpsFallback
      ? feedUrl
      : feedUrl.replace(/^https:/, "webcal:");
  };

  return (
      <main className="overflow-x-hidden pb-24 bg-[#FAF9F6] dark:bg-neutral-950">
        <section className="md:relative md:left-1/2 md:w-screen md:-translate-x-1/2">

          <div className="relative">
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20">
              <div className="mx-auto flex min-h-[100svh]  items-center justify-center px-4 text-center md:px-8">
                <div className="flex flex-col items-center space-y-3">
                <h1 className=" text-6xl font-semibold tracking-[0.08em] text-white drop-shadow-[0_8px_24px_rgba(0,0,0,0.35)] md:text-8xl">
                  {overview.title}
                </h1>
                  <h1 className="max-w-4xl text-4xl font-semibold tracking-[0.08em] text-white drop-shadow-[0_8px_24px_rgba(0,0,0,0.35)] md:text-6xl">
                    17.-19. juli
                  </h1>

                <span className="mx-8 md:text-6xl text-4xl text-white">𓆛𓆝 𓆜 𓆞 𓆟</span>
                </div>
              </div>
            </div>
            <video
              autoPlay
              muted
              loop
              playsInline
              className="block h-[100svh] w-full object-cover md:rounded-none"            >
              <source src="/stillefjerdingvideo.mov" type="video/mp4" />
            </video>


            <section className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden py-8 text-neutral-900 dark:text-neutral-50">
              <div className="fish-track whitespace-nowrap text-5xl md:text-7xl">
                <span className="mx-8 inline-block">𓆛𓆝 𓆜 𓆞 𓆟</span>
                <span className="mx-8 inline-block">𓆛𓆝 𓆜 𓆞 𓆟</span>
                <span className="mx-8 inline-block">𓆛𓆝 𓆜 𓆞 𓆟</span>
                <span className="mx-8 inline-block">𓆛𓆝 𓆜 𓆞 𓆟</span>
              </div>
            </section>


            <div className="mx-auto max-w-6xl px-4">




            <p className="mt-8 max-w-3xl whitespace-pre-line text-base leading-8 text-neutral-700 md:text-xl md:leading-9 dark:text-neutral-300">
              {overview.description}
            </p>

              <section className="mt-12 max-w-3xl">
                <div className="space-y-3">
                  {infoItems.map((item) => {
                    const isOpen = openInfoItem === item.title;

                    return (
                      <div
                        key={item.title}
                        className="border border-neutral-200 bg-white/70 dark:border-neutral-800 dark:bg-neutral-950/70"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenInfoItem((current) =>
                              current === item.title ? null : item.title,
                            )
                          }
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-neutral-950 dark:text-neutral-50"
                          aria-expanded={isOpen}
                        >
                          <span className="text-lg font-semibold md:text-xl">
                            {item.title}
                          </span>
                          <span
                            className={`material-symbols-outlined text-[2rem] leading-none transition-transform duration-300 ease-out ${
                              isOpen ? "rotate-180" : "rotate-0"
                            }`}
                            aria-hidden="true"
                          >
                            keyboard_arrow_down
                          </span>
                        </button>

                        <div
                          className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                            isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                          }`}
                        >
                          <div className="overflow-hidden">
                            <div
                              className={`border-t border-neutral-200 px-5 transition-[padding,opacity] duration-300 ease-out dark:border-neutral-800 ${
                                isOpen ? "pb-5 pt-4 opacity-100" : "pb-0 pt-0 opacity-0"
                              }`}
                            >
                              <p className="whitespace-pre-line text-sm leading-7 text-neutral-700 md:text-base md:leading-8 dark:text-neutral-300">
                                {item.body}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="mt-10 mb-10">
                <video
                    controls
                    playsInline
                    poster="/poster.png"
                    className="block sm:h-[100svh] w-full object-cover md:rounded-none"
                >
                  <source src="/video.MP4" type="video/mp4" />
                </video>


              </div>

              <h2 className="mt-10 text-3xl font-semibold text-neutral-950 dark:text-neutral-50">
                Bli med på moroa!
              </h2>

              <p className="mt-3 mb-3 font-bold text-lg max-w-2xl leading-7 text-neutral-600 dark:text-neutral-300">
                Billetter kan kjøpes her:
              </p>

              <Button variant={"primary"} href={"https://event.getynet.com/viewEventNew.php?event=kJQXHsgPXMDMy3VbK79NZcQpyriB4pzvPVrjkS4Pfnry66tlaQ3uXaldt%2FWMyUv1LpYDlrYYZw20msyADsnY2g%3D%3D&languageID=no&show_form=1"}>
                Kjøp billetter
              </Button>


              <div>
              {canEdit && (
                  <Link
                      href="/stillefjerding/opprett"
                      className="inline-flex items-center justify-center mt-10 rounded-2xl bg-neutral-800 px-5 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#034d99]"
                  >
                    Rediger innhold
                  </Link>
              )}

              </div>
          </div>



          <div className="mt-8 mx-auto max-w-6xl ">


          </div>
        </div>
      </section>

        <section className="mx-auto max-w-6xl px-4">


      {/*<section className="mt-8 mb-8">*/}
      {/*  <div className="rounded-lg border border-white/60 bg-white/70 p-2 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/70">*/}
      {/*    <div className="relative grid grid-cols-2">*/}
      {/*      <div*/}
      {/*        aria-hidden="true"*/}
      {/*        className={`absolute bottom-0 left-0 top-0 w-1/2 rounded-lg bg-neutral-800 transition-transform duration-300 ease-out ${*/}
      {/*          activeView === "attendees" ? "translate-x-full" : "translate-x-0"*/}
      {/*        }`}*/}
      {/*      />*/}

      {/*      <button*/}
      {/*        type="button"*/}
      {/*        onClick={() => setActiveView("program")}*/}
      {/*        className={`relative z-10 rounded-[1.5rem] px-5 py-3 text-sm font-medium transition-colors md:text-base ${*/}
      {/*          activeView === "program"*/}
      {/*            ? "text-white"*/}
      {/*            : "text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-neutral-50"*/}
      {/*        }`}*/}
      {/*      >*/}
      {/*        Program*/}
      {/*      </button>*/}

      {/*      <button*/}
      {/*        type="button"*/}
      {/*        onClick={() => setActiveView("attendees")}*/}
      {/*        className={`relative z-10 rounded-[1.5rem] px-5 py-3 text-sm font-medium transition-colors md:text-base ${*/}
      {/*          activeView === "attendees"*/}
      {/*            ? "text-white"*/}
      {/*            : "text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-neutral-50"*/}
      {/*        }`}*/}
      {/*      >*/}
      {/*        Påmeldte*/}
      {/*      </button>*/}
      {/*    </div>*/}
      {/*  </div>*/}
      {/*</section>*/}

      {activeView === "attendees" ? (
        <section className="mt-8">
          <div className="rounded-[2rem] border border-white/60 bg-white/70 p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/70">
            <div className="mb-4">
              <h2 className="mt-3 text-3xl font-semibold text-neutral-950 dark:text-neutral-50">
                Bli med på moroa!
              </h2>

              <p className="mt-3 mb-3 font-bold text-lg max-w-2xl leading-7 text-neutral-600 dark:text-neutral-300">
                Billetter kan kjøpes her:
              </p>

              {/*<Button variant={"primary"} href={"https://www.meloynf.no/"}>*/}
              {/*  Kjøp billetter*/}
              {/*</Button>*/}

              <p className="mt-3 mb-3 text-sm max-w-2xl leading-7 text-neutral-600 dark:text-neutral-300">
                Husk å kom tilbake hit og melde deg på etter du har kjøpt billett!
              </p>

            </div>

            <RSVPSection
              occurrenceId={STILLEFJERDING_RSVP_OCCURRENCE_ID}
              eventTitle={overview.title}
            />
          </div>
        </section>
      ) : (
        <>
      <section className="mt-0 md:mt-10">
        <div className=" flex items-end justify-between gap-4">
          {/*<div>*/}
          {/*  <h2 className="text-3xl font-semibold text-neutral-950 md:text-4xl dark:text-neutral-50">*/}
          {/*    Kart*/}
          {/*  </h2>*/}
          {/*  <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-300">*/}
          {/*    Utvalgte steder for Meløydagan. Trykk på et ikon for å markere*/}
          {/*    stedet, og rute vises automatisk der det er lagt inn startpunkt.*/}
          {/*  </p>*/}
          {/*</div>*/}
        </div>

        <div className="grid gap-6">
          <div className="h-[440px] overflow-hidden border border-white/60 bg-white/60 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/60">
            <MeloydaganMap
              locations={locations}
              mapArea={mapArea}
              selectedLocationId={selectedLocationId}
              onSelect={setSelectedLocationId}
            />
          </div>
        </div>
      </section>

      {/*<section className="mt-16">*/}
      {/*  <div className="mb-6">*/}
      {/*    <h2 className="text-3xl font-semibold text-neutral-950 md:text-4xl dark:text-neutral-50">*/}
      {/*      Oppslagstavle*/}
      {/*    </h2>*/}

      {/*  </div>*/}

      {/*  {newsItems.length === 0 ? (*/}
      {/*      <div className="rounded-[2rem] border border-dashed border-neutral-300 bg-white/60 px-6 py-12 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:bg-neutral-950/60 dark:text-neutral-400">*/}
      {/*        Ingen info publisert enda.*/}
      {/*      </div>*/}
      {/*  ) : (*/}
      {/*      <div className="-mx-4 overflow-x-auto px-4 pb-3 md:mx-0 md:px-0">*/}
      {/*        <div className="flex snap-x snap-mandatory gap-5 md:grid md:grid-cols-2">*/}
      {/*          {newsItems.map((newsItem) => (*/}
      {/*            <Link*/}
      {/*              key={newsItem.id}*/}
      {/*              href={`/stillefjerding/nyheter/${newsItem.slug}`}*/}
      {/*              className="block min-w-[19rem] snap-start overflow-hidden rounded-[2rem] border border-white/60 bg-white/75 shadow-sm transition-transform hover:-translate-y-1 md:min-w-0 dark:border-neutral-800 dark:bg-neutral-950/75"*/}
      {/*            >*/}
      {/*              {newsItem.imageUrl && (*/}
      {/*                // eslint-disable-next-line @next/next/no-img-element*/}
      {/*                <img*/}
      {/*                  src={newsItem.imageUrl}*/}
      {/*                  alt={newsItem.title}*/}
      {/*                  className="h-56 w-full object-cover sm:h-72"*/}
      {/*                />*/}
      {/*              )}*/}

      {/*              <div className="p-5">*/}
      {/*                {newsItem.createdAt && (*/}
      {/*                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">*/}
      {/*                    {formatNewsDate(newsItem.createdAt)}*/}
      {/*                  </p>*/}
      {/*                )}*/}
      {/*                <h3 className="mt-2 text-2xl font-semibold text-neutral-950 dark:text-neutral-50">*/}
      {/*                  {newsItem.title}*/}
      {/*                </h3>*/}
      {/*                <p className="mt-3 text-sm font-medium text-neutral-700 dark:text-neutral-200">*/}
      {/*                  {newsItem.description}*/}
      {/*                </p>*/}
      {/*                /!*<p className="mt-4 line-clamp-5 whitespace-pre-line text-sm leading-7 text-neutral-700 dark:text-neutral-300">*!/*/}
      {/*                /!*  {newsItem.body}*!/*/}
      {/*                /!*</p>*!/*/}
      {/*                <p className="mt-5 text-sm font-semibold text-[#023e7d] dark:text-sky-300">*/}
      {/*                  Les hele saken*/}
      {/*                </p>*/}
      {/*              </div>*/}
      {/*            </Link>*/}
      {/*          ))}*/}
      {/*        </div>*/}
      {/*      </div>*/}
      {/*  )}*/}
      {/*</section>*/}



      <section className="mt-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl font-semibold text-neutral-950 md:text-4xl dark:text-neutral-50">
            Program
          </h2>
          {events.length > 0 && (
            <button
              type="button"
              onClick={subscribeToProgramCalendar}
              className="inline-flex items-center justify-center rounded-2xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              Importer til kalender
            </button>
          )}
          {/*<p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-300">*/}
          {/*  Hele programmet samlet på ett sted, sortert etter dag og klokkeslett.*/}
          {/*</p>*/}
        </div>

        {eventsByDate.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-neutral-300 bg-white/60 px-6 py-12 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:bg-neutral-950/60 dark:text-neutral-400">
            Programmet er ikke publisert enda.
          </div>
        ) : (
          <div className="space-y-10">
            {eventsByDate.map(([date, entries]) => (
              <section key={date}>
                <div className="mb-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-neutral-300 dark:bg-neutral-700" />
                  <h3 className="text-sm font-semibold uppercase tracking-[0.22em] text-neutral-500 dark:text-neutral-400">
                    {formatEventDate(date)}
                  </h3>
                  <div className="h-px flex-1 bg-neutral-300 dark:bg-neutral-700" />
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                  {entries.map((event) => {
                    const eventType = eventTypeMap.get(event.eventTypeId) ?? null;
                    const location =
                      event.locationId.length > 0
                        ? locationMap.get(event.locationId) ?? null
                        : null;
                    const placeLabel = location?.title || event.venueLabel || "Sted kommer";
                    const hasSpotify = Boolean(event.spotifyEmbedUrl);

                    const cardContent = (
                      <article
                        className={`overflow-hidden transition-transform duration-300 group-hover:-translate-y-1 ${
                          hasSpotify ? "cursor-pointer" : ""
                        }`}
                      >
                        <div className="relative aspect-[3/2] overflow-hidden">
                          {event.imageUrl ? (
                            <>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={event.imageUrl}
                                alt={event.title}
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/5" />
                            </>
                          ) : (
                            <div className="absolute inset-0 bg-gradient-to-br from-[#023e7d] via-[#0466c8] to-[#90e0ef]" />
                          )}

                          {hasSpotify && (
                            <div className="absolute right-4 top-4 z-10">
                              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white shadow-sm backdrop-blur-md">
                                <svg
                                  aria-hidden="true"
                                  viewBox="0 0 24 24"
                                  className="h-5 w-5"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M9 18V6l10-2v12" />
                                  <circle cx="6" cy="18" r="3" />
                                  <circle cx="16" cy="16" r="3" />
                                </svg>
                              </span>
                            </div>
                          )}

                          <div className="absolute inset-x-0 bottom-0 z-10 p-4 md:p-5">
                            <div className="flex flex-wrap gap-1.5">
                              <span className="inline-flex items-center rounded-full bg-black/55 px-2 py-1.5 text-xs font-medium text-white shadow-sm backdrop-blur-md">
                                {eventType?.emoji ? `${eventType.emoji} ` : ""}
                                {eventType?.name ?? "Ukjent type"}
                              </span>
                              <span className="inline-flex items-center rounded-full bg-black/55 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm backdrop-blur-md">
                                {event.startTime}
                                {event.endTime ? ` - ${event.endTime}` : ""}
                              </span>
                              <span className="inline-flex items-center rounded-full bg-black/55 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm backdrop-blur-md">
                                📍 {placeLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col justify-start px-0 pb-0 pt-3 text-neutral-950 dark:text-neutral-50">
                          <div className="space-y-3">
                            <h3 className="text-2xl font-semibold leading-tight md:text-3xl">
                              {event.title}
                            </h3>

                            {event.description && (
                              <p className="line-clamp-6 text-sm leading-6 text-neutral-700 md:max-w-[36ch] md:text-base md:leading-7 dark:text-neutral-300">
                                {event.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </article>
                    );

                    return (
                      <button
                        key={event.id}
                        type="button"
                        onClick={() => setSelectedProgramEvent(event)}
                        className="group m-0 block w-full self-start appearance-none border-0 bg-transparent p-0 text-left font-inherit leading-inherit text-inherit"
                        aria-label={`Åpne programdetaljer for ${event.title}`}
                      >
                        {cardContent}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        <h2 className="mt-20 text-3xl font-semibold text-neutral-950 dark:text-neutral-50">
          Bli med på moroa!
        </h2>

        <p className="mt-3 mb-3 font-bold text-lg max-w-2xl leading-7 text-neutral-600 dark:text-neutral-300">
          Billetter kan kjøpes her:
        </p>

        <Button variant={"primary"} href={"https://event.getynet.com/viewEventNew.php?event=kJQXHsgPXMDMy3VbK79NZcQpyriB4pzvPVrjkS4Pfnry66tlaQ3uXaldt%2FWMyUv1LpYDlrYYZw20msyADsnY2g%3D%3D&languageID=no&show_form=1"}>
          Kjøp billetter
        </Button>
      </section>






      <section className="mt-16">
        <div className="mb-6">
          <h2 className="text-3xl font-semibold text-neutral-950 md:text-4xl dark:text-neutral-50">
            Galleri
          </h2>
        </div>

        {galleryItems.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-neutral-300 bg-white/60 px-6 py-12 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:bg-neutral-950/60 dark:text-neutral-400">
            Ingen bilder publisert enda.
          </div>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4 pb-3 md:mx-0 md:px-0">
            <div className="flex snap-x snap-mandatory gap-4 md:grid md:grid-cols-3">
              {galleryItems.map((galleryItem) => (
                <article
                  key={galleryItem.id}
                  className="min-w-[20rem] snap-start overflow-hidden md:min-w-0 dark:border-neutral-800 dark:bg-neutral-950/75"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={galleryItem.imageUrl}
                    alt={galleryItem.title || "Galleribilde fra Meløydagan"}
                    className="h-72 w-full object-cover"
                  />
                  {galleryItem.title && (
                    <div className="py-5">
                      <h4 className="text-lg  text-neutral-950 dark:text-neutral-50">
                        {galleryItem.title}
                      </h4>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="mt-16">
        <div className="mb-6">
          <h2 className="text-3xl font-semibold text-neutral-950 md:text-4xl dark:text-neutral-50">
            Tips og triks
          </h2>
        </div>

        {tips.length === 0 ? (
            <div className="rounded-[2rem] border border-dashed border-neutral-300 bg-white/60 px-6 py-12 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:bg-neutral-950/60 dark:text-neutral-400">
              Ingen tips publisert enda.
            </div>
        ) : (
            <div className="-mx-4 overflow-x-auto px-4 pb-3 md:mx-0 md:px-0">
              <div className="flex items-stretch snap-x snap-mandatory gap-4 md:grid md:grid-cols-3">
                {tips.map((tip) => (
                    <article
                        key={tip.id}
                        className="flex min-w-[17.5rem] flex-col snap-start border border-white/60 bg-white/75 p-5 shadow-sm md:min-w-0 dark:border-neutral-800 dark:bg-neutral-950/75"
                    >
                      <div className="flex h-20 w-20 items-center justify-center rounded-[1.75rem] bg-neutral-100 text-5xl dark:bg-neutral-900">
                        {tip.emoji}
                      </div>

                      <h4 className="mt-5 text-xl text-neutral-950 dark:text-neutral-50">
                        {tip.title}
                      </h4>

                      <div className="mt-auto pt-6">
                        <Link
                            href={tip.linkUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex self-start items-center justify-center rounded-2xl bg-neutral-800 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-900"
                        >
                          Les mer
                        </Link>
                      </div>
                    </article>
                ))}
              </div>
            </div>
        )}
      </section>

        </>
      )}

      {overview.contactInfo?.trim() && (
        <section className="mt-16 overflow-hidden">
          <div className="px-6 py-8 md:px-8 md:py-10">

            <div className="mt-4 max-w-3xl text-base leading-8 text-neutral-800 dark:text-neutral-100">
              {renderAutoLinkedText(overview.contactInfo)}
            </div>
          </div>
        </section>
      )}

      <AnimatedModal
        isOpen={selectedProgramEvent !== null}
        onClose={() => setSelectedProgramEvent(null)}
        title={selectedProgramEvent?.title}
        description={
          selectedProgramEvent
            ? formatProgramEventDateTime(
                selectedProgramEvent.date,
                selectedProgramEvent.startTime,
                selectedProgramEvent.endTime,
              )
            : undefined
        }
        maxWidthClassName="max-w-3xl"
      >
        {selectedProgramEvent ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2 text-sm text-neutral-600 dark:text-neutral-300">
              {selectedProgramEventType && (
                <span className="inline-flex items-center rounded-full bg-neutral-100 px-3 py-1.5 dark:bg-neutral-800">
                  {selectedProgramEventType.emoji} {selectedProgramEventType.name}
                </span>
              )}
              <span className="inline-flex items-center rounded-full bg-neutral-100 px-3 py-1.5 dark:bg-neutral-800">
                📍 {selectedProgramPlaceLabel}
              </span>
            </div>

            {selectedProgramEvent.description && (
              <p className="text-base leading-8 text-neutral-700 dark:text-neutral-300">
                {selectedProgramEvent.description}
              </p>
            )}

            {selectedProgramEvent.spotifyEmbedUrl ? (
              <iframe
                src={selectedProgramEvent.spotifyEmbedUrl}
                title={`Spotify for ${selectedProgramEvent.title}`}
                className="h-[352px] w-full"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              />
            ) : null}
          </div>
        ) : null}
      </AnimatedModal>

        </section>


     </main>
  );
}
