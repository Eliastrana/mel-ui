"use client";

import React from "react";
import Link from "next/link";
import { FaChevronRight, FaPhoneAlt, FaInfoCircle, FaRegCalendar, FaShip } from "react-icons/fa";
import type { ChatBlock, ChatBooking, ChatEvent, ChatFerry, ChatLokalinfo, ChatNews, ChatPlace } from "@/lib/chat";

const photo = (url: string | undefined, w: number, h: number) =>
  url ? `${url.split("?")[0]}?w=${w}&h=${h}&fit=crop&auto=format&q=70` : undefined;

const monthOf = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`);
  const m = d.toLocaleDateString("nb-NO", { month: "short" }).replace(".", "");
  return { day: d.getDate(), month: m.charAt(0).toUpperCase() + m.slice(1) };
};

const listCard = "overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-[#0f2f2d]";
const row = "flex items-center gap-3 px-3.5 py-3 transition hover:bg-[#f5f6f2] dark:hover:bg-white/5";
const divider = "border-t border-[#dde5de] dark:border-white/10";
const title = "text-base font-bold leading-snug text-neutral-900 dark:text-white";
const meta = "text-sm text-[#5e726e] dark:text-neutral-400";
const chevron = <FaChevronRight className="h-3 w-3 shrink-0 text-[#5e726e] dark:text-neutral-400" aria-hidden />;

function Label({ children }: { children: string }) {
  return <p className="mb-2 text-sm font-bold text-[#5e726e] dark:text-neutral-400">{children}</p>;
}

/** A photo-led card: the picture fills it, with the name set over a soft gradient. */
function PlaceCard({ place, single, onNavigate }: { place: ChatPlace; single: boolean; onNavigate: () => void }) {
  const src = photo(place.imageUrl, 640, 480);
  return (
    <Link
      href={`/lokasjoner/${place.slug}`}
      onClick={onNavigate}
      className={`group relative block shrink-0 snap-start overflow-hidden rounded-[22px] bg-[#0e6b63] shadow-sm ${single ? "h-56 w-full" : "h-52 w-64"}`}
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b2b29]/90 via-[#0b2b29]/35 to-transparent" />
      {place.kategori && (
        <span className="absolute left-3 top-3 rounded-full bg-black/35 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
          {place.kategori}
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
        <p className="line-clamp-2 text-lg font-bold leading-tight">{place.title}</p>
        {place.description && <p className="mt-1 line-clamp-2 text-sm text-white/80">{place.description}</p>}
      </div>
    </Link>
  );
}

function Places({ items, onNavigate }: { items: ChatPlace[]; onNavigate: () => void }) {
  if (items.length === 1) return <PlaceCard place={items[0]} single onNavigate={onNavigate} />;
  return (
    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.map((p) => (
        <PlaceCard key={p.id} place={p} single={false} onNavigate={onNavigate} />
      ))}
    </div>
  );
}

function Events({ items, onNavigate }: { items: ChatEvent[]; onNavigate: () => void }) {
  return (
    <div className={listCard}>
      {items.map((e, i) => {
        const { day, month } = monthOf(e.date);
        return (
          <Link key={e.id} href={`/kalender/${encodeURIComponent(e.eventId)}/${e.date}`} onClick={onNavigate} className={`${row} ${i > 0 ? divider : ""}`}>
            <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-[#d9ece4] text-[#0e6b63] dark:bg-[#153a37] dark:text-[#7cc4b6]">
              <span className="text-lg font-extrabold leading-none">{day}</span>
              <span className="text-[11px] font-semibold leading-tight">{month}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className={`${title} line-clamp-2 block`}>{e.title.trim()}</span>
              <span className={`${meta} block truncate`}>
                {e.time}
                {e.endTime ? `–${e.endTime}` : ""}
                {e.location ? ` · ${e.location}` : ""}
              </span>
            </span>
            {chevron}
          </Link>
        );
      })}
    </div>
  );
}

function News({ items, onNavigate }: { items: ChatNews[]; onNavigate: () => void }) {
  return (
    <div className={listCard}>
      {items.map((n, i) => {
        const src = photo(n.imageUrl, 160, 160);
        const date = n.publishedAt ? new Date(n.publishedAt).toLocaleDateString("nb-NO", { day: "numeric", month: "short" }) : "";
        return (
          <Link key={n.id} href={`/nyhet/${n.slug}`} onClick={onNavigate} className={`${row} ${i > 0 ? divider : ""}`}>
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="h-12 w-12 shrink-0 rounded-xl bg-[#d9ece4] dark:bg-[#153a37]" />
            )}
            <span className="min-w-0 flex-1">
              <span className={`${title} line-clamp-2 block`}>{n.title}</span>
              <span className={`${meta} block truncate`}>{[n.kategori, date].filter(Boolean).join(" · ")}</span>
            </span>
            {chevron}
          </Link>
        );
      })}
    </div>
  );
}

function Lokalinfo({ items, onNavigate }: { items: ChatLokalinfo[]; onNavigate: () => void }) {
  return (
    <div className={listCard}>
      {items.map((l, i) => (
        <div key={l.id} className={i > 0 ? divider : ""}>
          <Link href={`/lokalinfo/${l.slug}`} onClick={onNavigate} className={row}>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#d9ece4] text-[#0e6b63] dark:bg-[#153a37] dark:text-[#7cc4b6]">
              <FaInfoCircle className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`${title} line-clamp-2 block`}>{l.title}</span>
              {(l.ingress || l.kategori) && <span className={`${meta} line-clamp-2 block`}>{l.ingress || l.kategori}</span>}
            </span>
            {chevron}
          </Link>
          {l.contact?.phone && (
            <a
              href={`tel:${l.contact.phone.replace(/\s/g, "")}`}
              className="mx-3.5 mb-3 -mt-1 inline-flex max-w-full items-center gap-2 rounded-full bg-[#d9ece4] px-3 py-1.5 text-sm font-semibold text-[#0e6b63] dark:bg-[#153a37] dark:text-[#7cc4b6]"
            >
              <FaPhoneAlt className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate">
                {l.contact.name ? `${l.contact.name} · ` : ""}
                {l.contact.phone}
              </span>
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

function Ferry({ items, onNavigate }: { items: ChatFerry[]; onNavigate: () => void }) {
  return (
    <div className="space-y-2.5">
      {items.map((stop) => (
        <Link key={stop.id} href="/ferga" onClick={onNavigate} className={`${listCard} block p-3.5`}>
          <span className="mb-2 flex items-center gap-2 text-base font-bold text-[#0e6b63] dark:text-[#7cc4b6]">
            <FaShip className="h-4 w-4" aria-hidden />
            {stop.stop}
          </span>
          {stop.departures.length === 0 ? (
            <span className={meta}>Ingen kommende avganger akkurat nå.</span>
          ) : (
            stop.departures.slice(0, 3).map((d, i) => (
              <span key={`${d.time}-${i}`} className={`flex items-center gap-3 py-2 ${i > 0 ? divider : ""}`}>
                <span className={`w-16 shrink-0 text-xl font-extrabold tabular-nums ${d.cancelled ? "text-[#5e726e] line-through" : "text-neutral-900 dark:text-white"}`}>{d.time}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold text-neutral-900 dark:text-white">{d.destination}</span>
                  <span className={`${meta} block truncate`}>
                    {[d.day.charAt(0).toUpperCase() + d.day.slice(1), d.requestStop ? "Stopper ved anrop" : ""].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {d.cancelled ? (
                  <span className="text-sm font-bold text-[#b3261e]">Innstilt</span>
                ) : d.realtime ? (
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-[#0e6b63] dark:text-[#7cc4b6]">
                    <span className="h-2 w-2 rounded-full bg-[#2e9e5b]" />
                    Sanntid
                  </span>
                ) : (
                  <span className={meta}>Rutetid</span>
                )}
              </span>
            ))
          )}
        </Link>
      ))}
    </div>
  );
}

function Booking({ items, onNavigate }: { items: ChatBooking[]; onNavigate: () => void }) {
  const range = (a: string, b: string) => {
    const f = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
    return a === b ? f(a) : `${f(a)} – ${f(b)}`;
  };
  return (
    <div className="space-y-2.5">
      {items.map((b) => {
        const body = (
          <span className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#d9ece4] text-[#0e6b63] dark:bg-[#153a37] dark:text-[#7cc4b6]">
              <FaRegCalendar className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`${title} block`}>{b.name}</span>
              <span className={`${meta} block`}>{range(b.from, b.to)}</span>
            </span>
            <span className={`rounded-full px-3 py-1 text-sm font-bold ${b.free ? "bg-[#d9ece4] text-[#0e6b63] dark:bg-[#153a37] dark:text-[#7cc4b6]" : "bg-[#f6e3e1] text-[#b3382c]"}`}>
              {b.free ? "Ledig" : "Opptatt"}
            </span>
          </span>
        );
        // The website's booking page covers Fjellheimen; the other places are booked in the app.
        return b.hytte === "fjellheim" ? (
          <Link key={b.id} href="/booking" onClick={onNavigate} className={`${listCard} block p-3.5 transition hover:bg-[#f5f6f2] dark:hover:bg-white/5`}>
            {body}
          </Link>
        ) : (
          <div key={b.id} className={`${listCard} p-3.5`}>
            {body}
            <p className={`${meta} mt-2`}>Send forespørsel i Meløya-appen.</p>
          </div>
        );
      })}
    </div>
  );
}

/** The cards under an answer. Clicking one opens its page, so the chat closes. */
export default function ChatBlocks({ blocks, onNavigate }: { blocks: ChatBlock[]; onNavigate: () => void }) {
  return (
    <div className="space-y-4">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "places":
            return <div key={i}><Label>Steder</Label><Places items={b.items} onNavigate={onNavigate} /></div>;
          case "events":
            return <div key={i}><Label>Arrangementer</Label><Events items={b.items} onNavigate={onNavigate} /></div>;
          case "news":
            return <div key={i}><Label>Nyheter</Label><News items={b.items} onNavigate={onNavigate} /></div>;
          case "lokalinfo":
            return <div key={i}><Label>Lokalinfo</Label><Lokalinfo items={b.items} onNavigate={onNavigate} /></div>;
          case "ferry":
            return <div key={i}><Label>Ferge</Label><Ferry items={b.items} onNavigate={onNavigate} /></div>;
          case "booking":
            return <div key={i}><Label>Booking</Label><Booking items={b.items} onNavigate={onNavigate} /></div>;
        }
      })}
    </div>
  );
}
