"use client";

import Image from "next/image";
import { FaChevronRight, FaMapMarkerAlt, FaRegCalendar } from "react-icons/fa";
import dayjs from "@/app/utils/dayjsConfig";
import Comments from "@/components/util/Comments";
import RSVPSection from "@/components/util/RSPVSection";
import Reactions from "@/components/util/Reactions";
import EventViewTracker from "@/components/calendar/EventViewTracker";

type EventOccurrenceContentProps = {
  eventId: string;
  date: string;
  occurrence: {
    title: string;
    description?: string;
    location?: string;
    imageUrl?: string;
    occurrenceDate: string | Date;
    endTime?: string;
  };
  className?: string;
  trackView?: boolean;
};

export default function EventOccurrenceContent({
  eventId,
  date,
  occurrence,
  className = "max-w-3xl mx-auto px-4 py-28",
  trackView = true,
}: EventOccurrenceContentProps) {
  const occurrenceId = `${eventId}_${date}`;
  const start = dayjs(occurrence.occurrenceDate).tz("Europe/Oslo");
  const end = occurrence.endTime
    ? dayjs(occurrence.endTime).tz("Europe/Oslo")
    : null;

  return (
    <main className={className}>
      {trackView && (
        <EventViewTracker
          occurrenceId={occurrenceId}
          eventId={eventId}
          date={date}
          title={occurrence.title}
          description={occurrence.description ?? null}
          location={occurrence.location ?? null}
          occurrenceDate={start.toISOString()}
        />
      )}

      {occurrence.imageUrl && (
        <div className="mb-5 overflow-hidden rounded-[20px]">
          <Image
            src={occurrence.imageUrl}
            alt={occurrence.title}
            width={2000}
            height={1500}
            className="h-auto w-full"
            priority
          />
        </div>
      )}

      <h1 className="mb-1 text-4xl leading-tight">{occurrence.title}</h1>

      {/* Facts card, as in the app: icon tiles with date and time, place and a link to the map */}
      <div className="mt-4 overflow-hidden rounded-[20px] bg-white shadow-sm dark:bg-[#0f2f2d]">
        <div className="flex items-center gap-3 p-3.5">
          <FactIcon><FaRegCalendar /></FactIcon>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-neutral-900 dark:text-white">
              {start.format("dddd D. MMMM YYYY").replace(/^./, (c) => c.toUpperCase())}
            </p>
            <p className="mt-px text-sm text-[#5e726e] dark:text-neutral-400">
              {start.format("HH:mm")}
              {end ? ` – ${end.format("HH:mm")}` : ""}
            </p>
          </div>
        </div>
        {occurrence.location && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${occurrence.location}, Meløy`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 border-t border-[#dde5de] p-3.5 transition hover:bg-[#f5f6f2] dark:border-white/10 dark:hover:bg-white/5"
          >
            <FactIcon><FaMapMarkerAlt /></FactIcon>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-neutral-900 dark:text-white">{occurrence.location}</p>
              <p className="mt-px text-sm text-[#5e726e] dark:text-neutral-400">Vis i kart</p>
            </div>
            <FaChevronRight className="h-3.5 w-3.5 text-[#5e726e] dark:text-neutral-400" aria-hidden />
          </a>
        )}
      </div>

      <RSVPSection occurrenceId={occurrenceId} eventTitle={occurrence.title} />

      {occurrence.description && (
        <p className="mt-4 whitespace-pre-line text-[17px] leading-[27px]">{occurrence.description}</p>
      )}

      <Reactions occurrenceId={occurrenceId} />

      <Comments occurrenceId={occurrenceId} />
    </main>
  );
}

function FactIcon({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[10px] bg-[#d9ece4] text-[#0e6b63] dark:bg-[#153a37] dark:text-[#7cc4b6] [&>svg]:h-[17px] [&>svg]:w-[17px]" aria-hidden>
      {children}
    </span>
  );
}
