"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { db } from "@/lib/firebaseClient";
import { collection, getDocs } from "firebase/firestore";
import dayjs from "@/app/utils/dayjsConfig";
import relativeTime from "dayjs/plugin/relativeTime";
import { upscaleGoogleAvatar } from "@/utils";
import Comments from "@/components/util/Comments";
import Reactions from "@/components/util/Reactions";

dayjs.extend(relativeTime);

type PublicProfile = {
  id: string;
  displayName: string;
  birthday?: string | null;
  photoURL?: string | null;
};

type Row = PublicProfile & {
  nextISO: string;
  daysUntil: number;
  isToday: boolean;
};

function computeNextBirthday(birthdayYYYYMMDD: string) {
  const [y, m, d] = birthdayYYYYMMDD.split("-").map(Number);
  if (!y || !m || !d) return null;

  const today = dayjs().tz("Europe/Oslo").startOf("day");
  const build = (year: number) => {
    const mm = String(m).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    const cand = dayjs.tz(`${year}-${mm}-${dd}`, "Europe/Oslo");
    if (cand.isValid()) return cand;
    if (m === 2 && d === 29) return dayjs.tz(`${year}-02-28`, "Europe/Oslo");
    return null;
  };

  let next = build(today.year());
  if (!next) return null;
  if (next.isBefore(today, "day")) next = build(today.add(1, "year").year())!;
  const daysUntil = next.diff(today, "day");
  return { next, daysUntil, isToday: daysUntil === 0 };
}

export default function BirthdaysPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const snap = await getDocs(collection(db, "birthdays"));
        const items: PublicProfile[] = snap.docs.map((d) => {
          const v = d.data() as {
            displayName?: string;
            birthday?: string | null;
            photoURL?: string | null;
          };
          return {
            id: d.id,
            displayName: v.displayName ?? "Ukjent",
            birthday: v.birthday ?? null,
            photoURL: v.photoURL ?? null,
          };
        });

        const computed: Row[] = [];
        for (const p of items) {
          if (!p.birthday) continue;
          const info = computeNextBirthday(p.birthday);
          if (!info) continue;
          computed.push({
            ...p,
            nextISO: info.next.toISOString(),
            daysUntil: info.daysUntil,
            isToday: info.isToday,
          });
        }

        computed.sort((a, b) =>
          a.isToday === b.isToday
            ? a.daysUntil - b.daysUntil
            : a.isToday
              ? -1
              : 1,
        );

        setRows(computed);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const todayRows = useMemo(() => rows.filter((r) => r.isToday), [rows]);
  const upcoming = useMemo(() => rows.filter((r) => !r.isToday), [rows]);

  useEffect(() => {
    if (todayRows.length === 0) return;
    let cancelled = false;

    (async () => {
      const confetti = (await import("canvas-confetti")).default;

      const duration = 2500; // ms
      const end = Date.now() + duration;

      const tick = () => {
        if (cancelled) return;

        confetti({
          particleCount: 40,
          angle: 60,
          spread: 55,
          startVelocity: 60,
          gravity: 0.9,
          ticks: 200,
          origin: { x: 0, y: 1 },
        });

        confetti({
          particleCount: 40,
          angle: 120,
          spread: 55,
          startVelocity: 60,
          gravity: 0.9,
          ticks: 200,
          origin: { x: 1, y: 1 },
        });

        confetti({
          particleCount: 20,
          spread: 70,
          startVelocity: 55,
          gravity: 0.9,
          ticks: 180,
          origin: { x: 0.5, y: 1 },
        });

        if (Date.now() < end) {
          setTimeout(tick, 180 + Math.random() * 80);
        }
      };

      tick();
    })();

    return () => {
      cancelled = true;
    };
  }, [todayRows.length]);

  return (
    <main className="max-w-4xl mx-auto px-4 py-24">
      <h1 className="text-3xl font-bold mb-6">Bursdager</h1>

      {loading ? (
        <p className="text-sm text-gray-500">Laster bursdager…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray-500">Ingen bursdager funnet.</p>
      ) : (
        <>
          {todayRows.length > 0 && (
            <section className="mb-10">
              {todayRows.length === 1 ? (
                <div className="flex justify-center">
                  <div className="relative w-full rounded-2xl p-6 text-center">
                    <div className="pointer-events-none absolute inset-0 rounded-2xl" />
                    <div className="mx-auto w-72 h-72  overflow-hidden ring-2 ring-white shadow relative z-10">
                      {todayRows[0].photoURL ? (
                        <Image
                          src={
                            upscaleGoogleAvatar(todayRows[0].photoURL, 1000) ??
                            todayRows[0].photoURL
                          }
                          alt={todayRows[0].displayName}
                          width={1000}
                          height={1000}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl bg-white/70 dark:bg-black/30">
                          {(todayRows[0].displayName?.[0] ?? "U").toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="mt-4 text-4xl font-semibold relative z-10">
                        {todayRows[0].displayName}
                      </div>
                      <div className="mt-1 text-xl dark:text-gray-300 relative z-10">
                        🎊 Gratulerer med dagen! 🎊
                      </div>
                    </div>

                    <div className="text-left">
                      <h1 className="mt-6 mb-2 text-2xl  relative z-10">
                        Send en hilsen:
                      </h1>
                      <Reactions occurrenceId={`birthday-${todayRows[0].id}`} />
                      <Comments occurrenceId={`birthday-${todayRows[0].id}`} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {todayRows.map((p) => (
                    <div key={p.id}>
                      <div className="pointer-events-none absolute inset-0" />
                      {p.photoURL ? (
                        <Image
                          src={
                            upscaleGoogleAvatar(p.photoURL, 256) ?? p.photoURL
                          }
                          alt={p.displayName}
                          width={80}
                          height={80}
                          className="w-20 h-20 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-full flex items-center justify-center text-2xl bg-white/70 dark:bg-black/30">
                          {(p.displayName?.[0] ?? "U").toUpperCase()}
                        </div>
                      )}
                      <div className="mt-2 font-medium relative z-10">
                        {p.displayName}
                      </div>
                      <div className="text-xs relative z-10">🎉🎂</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <section>
            <h2 className="text-xl font-semibold mb-3">Neste bursdager</h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-gray-500">Ingen flere i køen.</p>
            ) : (
              <ul className="divide-y divide-gray-200 dark:divide-gray-800 rounded-xl ring-1 ring-black/5 dark:ring-white/10 overflow-hidden">
                {upcoming.map((p) => {
                  const next = dayjs(p.nextISO).tz("Europe/Oslo");
                  const friendly = next.format("D. MMM");
                  const rel = dayjs().tz("Europe/Oslo").to(next, true);
                  return (
                    <li
                      key={p.id}
                      className="p-4 flex items-center gap-3 bg-white dark:bg-[#0f2f2d]"
                    >
                      <div className="w-10 h-10 rounded-full overflow-hidden ring-1 ring-gray-300 dark:ring-gray-700 flex-shrink-0">
                        {p.photoURL ? (
                          <Image
                            src={
                              upscaleGoogleAvatar(p.photoURL, 256) ?? p.photoURL
                            }
                            alt={p.displayName}
                            width={40}
                            height={40}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-sm font-semibold bg-gray-200 dark:bg-gray-700">
                            {(p.displayName?.[0] ?? "U").toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-medium truncate">
                          {p.displayName}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">
                          {friendly} • om {rel}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
