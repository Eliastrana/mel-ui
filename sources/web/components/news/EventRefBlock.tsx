"use client";

import React, { useEffect, useMemo, useState } from "react";
import { FaChevronRight, FaMapMarkerAlt, FaRegCalendar, FaRegClock, FaUserFriends } from "react-icons/fa";
import { countAttendees } from "@/lib/attendees";
import Link from "next/link";
import dayjs from "@/app/utils/dayjsConfig";
import { expandRecurrences } from "@/app/utils/expandRecurrences";
import type { Aktiviteter } from "@/types/aktiviteter";

const TZ = "Europe/Oslo";

/** The occurrence to show: the next one that has not ended, else the last one (for events that are over). */
function pickOccurrence(event: Aktiviteter) {
  const now = new Date();
  const all = expandRecurrences([event], {
    from: new Date(now.getTime() - 400 * 864e5),
    to: new Date(now.getTime() + 800 * 864e5),
  });
  const upcoming = all.find((o) => o.occurrenceDate.getTime() + 3 * 36e5 >= now.getTime());
  return upcoming ?? all[all.length - 1] ?? null;
}

/** An arrangement inside an article: a card that opens the full arrangement in a modal. */
export default function EventRefBlock({ event }: { event?: Aktiviteter | null }) {
  const occurrence = useMemo(() => (event ? pickOccurrence(event) : null), [event]);
  const [going, setGoing] = useState(0);
  const occurrenceId = event && occurrence ? `${String(event._id).replace(/^drafts\./, "")}_${dayjs(occurrence.occurrenceDate).tz(TZ).format("YYYY-MM-DD")}` : null;
  useEffect(() => {
    if (!occurrenceId) return;
    let live = true;
    countAttendees(occurrenceId).then((n) => live && setGoing(n)).catch(() => {});
    return () => { live = false; };
  }, [occurrenceId]);
  if (!event || !occurrence) return null;

  const start = dayjs(occurrence.occurrenceDate).tz(TZ);
  const end = event.endTime ? dayjs(event.endTime).tz(TZ) : null;
  const day = start.format("YYYY-MM-DD");
  const id = String(event._id).replace(/^drafts\./, "");

  return (
    <>
      <Link
        href={`/kalender/${encodeURIComponent(id)}/${day}`}
        className="not-prose my-8 flex w-full flex-col gap-4 rounded-3xl bg-[#d9ece4] p-5 text-left transition hover:brightness-[0.98] dark:bg-[#0f2f2d]"
      >
        <span className="flex items-center justify-between text-base font-semibold text-[#0e6b63] dark:text-[#7cc4b6]">
          Arrangement
          <FaChevronRight className="h-3.5 w-3.5" aria-hidden />
        </span>
        <span
          className="text-3xl leading-tight text-neutral-900 dark:text-white"
          style={{ fontFamily: '"Redaction", Georgia, serif', fontWeight: 700 }}
        >
          {event.title}
        </span>
        <span className="flex flex-col gap-2.5 rounded-2xl bg-white/55 px-4 py-3 text-neutral-900 dark:bg-white/5 dark:text-white">
          <Row icon={<FaRegCalendar />} strong>{start.format("dddd D. MMMM").replace(/^./, (c) => c.toUpperCase())}</Row>
          <Row icon={<FaRegClock />} strong>
            {start.format("HH:mm")}
            {end ? ` – ${end.format("HH:mm")}` : ""}
          </Row>
          {event.location ? <Row icon={<FaMapMarkerAlt />}>{event.location}</Row> : null}
          {going > 0 ? (
            <Row icon={<FaUserFriends />}>
              {going} påmeldt{going === 1 ? "" : "e"}
            </Row>
          ) : null}
        </span>
      </Link>

    </>
  );
}

function Row({ icon, strong, children }: { icon: React.ReactNode; strong?: boolean; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-3">
      <span className="shrink-0 text-[#0e6b63] dark:text-[#7cc4b6] [&>svg]:h-4 [&>svg]:w-4" aria-hidden>
        {icon}
      </span>
      <span className={strong ? "text-lg font-bold" : "text-base"}>{children}</span>
    </span>
  );
}
