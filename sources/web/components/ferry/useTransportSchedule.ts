"use client";

import { useEffect, useState } from "react";
import { transportDate, type TransportSchedule } from "@/lib/transport";

/**
 * Today's and tomorrow's departures from /api/transport, refreshed every minute while the page is visible.
 * `schedule` is only set when it is fresh and for today; otherwise `unavailable` tells whether it failed or is stale.
 */
export function useTransportSchedule() {
  const [schedule, setSchedule] = useState<TransportSchedule | null>(null);
  const [error, setError] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let disposed = false;
    let inFlight = false;
    let controller: AbortController | undefined;
    async function refresh() {
      if (inFlight) return;
      inFlight = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 15_000);
      try {
        const response = await fetch("/api/transport", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Timetable unavailable");
        const data = (await response.json()) as TransportSchedule;
        if (!data.fetchedAt || !data.routes || !data.today || !data.tomorrow)
          throw new Error("Invalid timetable");
        if (!disposed) {
          setSchedule(data);
          setError(false);
        }
      } catch {
        if (!disposed) setError(true);
      } finally {
        clearTimeout(timeout);
        inFlight = false;
      }
    }
    const tick = () => {
      setNow(Date.now());
      if (!document.hidden) void refresh();
    };
    tick();
    const interval = setInterval(tick, 60_000);
    const onVisibility = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disposed = true;
      controller?.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [retry]);

  const usableSchedule =
    schedule &&
    now &&
    !error &&
    schedule.today === transportDate(new Date(now)) &&
    now - Date.parse(schedule.fetchedAt) < 180_000
      ? schedule
      : null;
  const unavailable = error || (schedule !== null && !usableSchedule);

  return {
    schedule: usableSchedule,
    now,
    unavailable,
    retry: () => setRetry((value) => value + 1),
  };
}
