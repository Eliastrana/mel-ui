"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  subscribeMeloydaganEditorStatus,
  subscribeMeloydaganEventBySlug,
  subscribeMeloydaganEventTypes,
  subscribeMeloydaganLocations,
  type MeloydaganEvent,
  type MeloydaganEventType,
  type MeloydaganLocation,
} from "@/lib/meloydagan";

function formatProgramDate(date: string) {
  if (!date) return "";

  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;

  return new Intl.DateTimeFormat("no-NO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(parsed);
}

function parseDescriptionLinks(description: string) {
  const urlPattern = /(https?:\/\/[^\s]+)/g;
  const urls = Array.from(description.matchAll(urlPattern), (match) => match[0]);
  const text = description
    .replace(urlPattern, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/ {2,}/g, " ")
    .trim();

  return { text, urls };
}

function getProgramLinkLabel(url: string) {
  try {
    const hostname = new URL(url).hostname.replace(/^www\./, "");

    if (hostname.includes("spotify")) return "Hør på Spotify";
    if (hostname.includes("ticketmaster")) return "Kjøp billetter";
    if (hostname.includes("youtube")) return "Se på YouTube";
    if (hostname.includes("facebook")) return "Åpne på Facebook";
    if (hostname.includes("instagram")) return "Åpne på Instagram";

    return "Åpne lenke";
  } catch {
    return "Åpne lenke";
  }
}

function EventTypeBadge({ eventType }: { eventType: MeloydaganEventType | null }) {
  if (!eventType) {
    return (
      <span className="inline-flex items-center rounded-full bg-neutral-200/95 px-3 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-800/95 dark:text-neutral-200">
        Ukjent type
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium"
      style={{
        backgroundColor: `${eventType.color}1A`,
        color: eventType.color,
      }}
    >
      <span aria-hidden="true" className="text-sm leading-none">
        {eventType.emoji}
      </span>
      {eventType.name}
    </span>
  );
}

export default function MeloydaganProgramPageClient({
  slug,
}: {
  slug: string;
}) {
  const { user } = useAuth();
  const [eventItem, setEventItem] = useState<MeloydaganEvent | null | undefined>(
    undefined,
  );
  const [eventTypes, setEventTypes] = useState<MeloydaganEventType[]>([]);
  const [locations, setLocations] = useState<MeloydaganLocation[]>([]);
  const [isEditor, setIsEditor] = useState(false);

  useEffect(() => {
    return subscribeMeloydaganEventBySlug(slug, setEventItem);
  }, [slug]);

  useEffect(() => {
    const unsubscribers = [
      subscribeMeloydaganEventTypes(setEventTypes),
      subscribeMeloydaganLocations(setLocations),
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

  if (eventItem === undefined) {
    return (
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-32 md:pt-40">
        <div className="rounded-[2rem] border border-white/60 bg-white/70 px-6 py-12 text-center text-sm text-neutral-500 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/70 dark:text-neutral-300">
          Laster programpost...
        </div>
      </main>
    );
  }

  if (!eventItem) {
    return (
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-32 md:pt-40">
        <div className="rounded-[2rem] border border-white/60 bg-white/70 px-6 py-12 text-center shadow-sm dark:border-neutral-800 dark:bg-neutral-950/70">
          <h1 className="text-3xl font-semibold text-neutral-950 dark:text-neutral-50">
            Fant ikke programposten
          </h1>
          <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-300">
            Denne programposten finnes ikke eller er ikke publisert.
          </p>
          <Link
            href="/stillefjerding"
            className="mt-6 inline-flex rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99]"
          >
            Tilbake til Stillefjerding
          </Link>
        </div>
      </main>
    );
  }

  const eventType = eventTypeMap.get(eventItem.eventTypeId) ?? null;
  const location =
    eventItem.locationId.length > 0
      ? locationMap.get(eventItem.locationId) ?? null
      : null;
  const placeLabel = location?.title || eventItem.venueLabel || "Sted kommer";
  const { text: descriptionText, urls: descriptionUrls } = parseDescriptionLinks(
    eventItem.description,
  );
  const canEdit = Boolean(user && isEditor);

  return (
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-32 md:pt-40">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
              href="/stillefjerding"
              className="inline-flex rounded-2xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
          >
            Tilbake til Stillefjerding
          </Link>

          {canEdit && (
              <Link
                  href="/stillefjerding/opprett"
                  className="inline-flex rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99]"
              >
                Rediger innhold
              </Link>
          )}
        </div>

        <article className="mt-8 overflow-hidden dark:border-neutral-800 dark:bg-neutral-950/80">
          {eventItem.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                  src={eventItem.imageUrl}
                  alt={eventItem.title}
                  className="h-auto w-full object-cover md:h-[70vh]"
              />
          ) : (
              <div className="h-72 w-full bg-gradient-to-br from-[#023e7d] via-[#0466c8] to-[#90e0ef]" />
          )}

          <div className="mt-10">
            <h1 className="text-4xl font-semibold text-neutral-950 dark:text-neutral-50 md:text-6xl">
              {eventItem.title}
            </h1>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <EventTypeBadge eventType={eventType} />

              <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
            {formatProgramDate(eventItem.date)}
          </span>

              <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
            {eventItem.startTime}
                {eventItem.endTime ? ` - ${eventItem.endTime}` : ""}
          </span>

              <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
            📍 {placeLabel}
          </span>
            </div>

            {descriptionText && (
                <div className="mt-8 whitespace-pre-line text-base leading-8 text-neutral-700 dark:text-neutral-300">
                  {descriptionText}
                </div>
            )}

            {descriptionUrls.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-3">
                  {descriptionUrls.map((url) => (
                      <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center rounded-2xl bg-[#023e7d] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99]"
                      >
                        {getProgramLinkLabel(url)}
                      </a>
                  ))}
                </div>
            )}

            {eventItem.spotifyEmbedUrl && (
                <div className="mt-8 overflow-hidden rounded-[1.5rem] border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900">
                  <iframe
                      src={eventItem.spotifyEmbedUrl}
                      width="100%"
                      height="152"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      title={`Spotify-spiller for ${eventItem.title}`}
                  />
                </div>
            )}
          </div>
        </article>
      </main>
  );
}