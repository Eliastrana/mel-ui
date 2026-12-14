"use client";

/** What the ticket overview and the page for one event share. */
import { useCallback, useEffect, useState } from "react";
import { Badge, Icon } from "@/components/admin/ui";
import { adminTickets, type AdminEvent, type AdminTicket } from "@/lib/adminApi";

export const TZ = "Europe/Oslo";
export const dt = (s: string | null, o: Intl.DateTimeFormatOptions) => (s ? new Intl.DateTimeFormat("nb-NO", { timeZone: TZ, ...o }).format(new Date(s)) : "—");
export const day = (s: string | null) => dt(s, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const time = (s: string | null) => dt(s, { hour: "2-digit", minute: "2-digit" });
export const stamp = (s: string | null) => dt(s, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const lines = (t: AdminTicket) => t.items.map((i) => `${i.qty} × ${i.type}`).join(" · ");

function Fact({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <Icon name={icon} className="text-[20px] text-[#0e6b63] dark:text-[#86bfb0]" />
      {children}
    </span>
  );
}

/** When and where first, then the prices, then who can scan: each told apart at a glance. */
export function EventFacts({ e, start }: { e: AdminEvent; start: string | null }) {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-base font-semibold">
        {start ? <Fact icon="calendar_today">{day(start)} kl. {time(start)}</Fact> : null}
        {e.location ? <Fact icon="location_on">{e.location}</Fact> : null}
      </div>
      {e.types.length ? (
        <div className="flex flex-wrap gap-2">
          {e.types.map((t) => (
            <span key={t.name} className="rounded-full bg-neutral-100 px-3 py-1 text-sm dark:bg-white/10">
              {t.name} <span className="font-bold">{t.price > 0 ? `${t.price} kr` : "gratis"}</span>
            </span>
          ))}
        </div>
      ) : null}
      {e.scanners.length ? (
        <div className="flex text-sm">
          <Fact icon="qr_code_scanner"><span><span className="text-neutral-500">Kan skanne: </span>{e.scanners.join(", ")}</span></Fact>
        </div>
      ) : null}
      {e.gone ? <Badge tone="red">Finnes ikke lenger i Sanity</Badge> : null}
    </div>
  );
}

function Status({ t }: { t: AdminTicket }) {
  if (t.status === "used") return <Badge>Skannet inn</Badge>;
  if (t.status === "cancelled") return <Badge tone="red">Kansellert</Badge>;
  return <Badge tone="grey">Ikke skannet</Badge>;
}

export function Tickets({ tickets }: { tickets: AdminTicket[] }) {
  return (
    <div className="overflow-auto rounded-2xl ring-1 ring-neutral-200 dark:ring-white/10">
      <table className="w-full whitespace-nowrap text-sm">
        <thead>
          <tr className="bg-neutral-50 text-left text-xs text-neutral-500 dark:bg-white/5">
            {["Kjøper", "E-post", "Billetter", "Personer", "Pris", "Kjøpt", "Status", "Skannet", "Skannet av"].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {tickets.map((t) => (
            <tr key={t.id} className="border-t border-neutral-100 dark:border-neutral-800">
              <td className="px-4 py-2.5 font-semibold">{t.holder}</td>
              <td className="px-4 py-2.5 text-neutral-500">{t.email || "—"}</td>
              <td className="px-4 py-2.5">{lines(t)}</td>
              <td className="px-4 py-2.5">{t.count}</td>
              <td className="px-4 py-2.5">{t.price > 0 ? `${t.price} kr` : "Gratis"}</td>
              <td className="px-4 py-2.5 text-neutral-500">{stamp(t.boughtAt)}</td>
              <td className="px-4 py-2.5"><Status t={t} /></td>
              <td className="px-4 py-2.5 text-neutral-500">{t.usedAt ? stamp(t.usedAt) : "—"}</td>
              <td className="px-4 py-2.5 text-neutral-500">{t.scannedBy ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Every event with its tickets, and a way to fetch them again. */
export function useAdminTickets() {
  const [events, setEvents] = useState<AdminEvent[] | null>(null);
  const [at, setAt] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const r = await adminTickets();
      setEvents(r.events);
      setAt(r.at);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e));
    }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  return { events, at, err, loading, load };
}
