// components/BirthdayToday.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/firebaseClient";
import {
  collection,
  getDocs,
  onSnapshot,
  query,
  where,
  type QueryDocumentSnapshot,
  type DocumentData,
} from "firebase/firestore";
import dayjs from "@/app/utils/dayjsConfig";
import { upscaleGoogleAvatar } from "@/utils";

type Person = {
  id: string;
  displayName: string;
  photoURL?: string | null;
  birthday?: string | null;
};

function toPerson(d: QueryDocumentSnapshot<DocumentData>): Person {
  const v = d.data();
  return {
    id: d.id,
    displayName: (v.displayName as string) ?? "Ukjent",
    photoURL: (v.photoURL as string | null) ?? null,
    birthday: (v.birthday as string | null) ?? null,
  };
}

function todayMD() {
  return dayjs().tz("Europe/Oslo").format("MM-DD");
}

export default function BirthdayToday() {
  const [people, setPeople] = useState<Person[]>([]);
  const [open, setOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!open) return;
      if (popRef.current && !popRef.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  useEffect(() => {
    const md = todayMD();
    const base = collection(db, "birthdays");
    const q1 = query(base, where("birthdayMD", "==", md));

    const unsub = onSnapshot(q1, async (snap) => {
      let list = snap.docs.map(toPerson);
      if (list.length === 0) {
        const all = await getDocs(base);
        list = all.docs
          .map(toPerson)
          .filter((p) => p.birthday?.slice(5, 10) === md);
      }
      setPeople(list);
    });

    return () => unsub();
  }, []);

  if (people.length === 0) return null;

  const first = people[0];
  const avatarUrl = first.photoURL
    ? (upscaleGoogleAvatar(first.photoURL, 256) ?? first.photoURL)
    : null;

  return (
    <div
      ref={popRef}
      className="
        relative z-50 w-full md:w-auto
         dark:bg-neutral-900
        p-4 md:p-8 rounded-2xl
        dark:hover:bg-neutral-800
        transition duration-300

      "
    >
      <Link
        href="/bursdag"
        className="
          flex items-center gap-4
          md:flex-col md:gap-6
          w-full
        "
      >
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Dagens bursdager"
          className="
            relative flex items-center justify-center
            flex-shrink-0
            w-16 h-16 rounded-full
            md:w-32 md:h-32 md:rounded-full
            overflow-hidden
            ring-1 ring-gray-300 dark:ring-gray-600
          "
        >
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={first.displayName}
              fill
              className="object-cover"
              sizes="(min-width: 768px) 128px, 64px"
              priority
            />
          ) : (
            <span className="w-full h-full flex items-center justify-center text-base md:text-xl font-semibold bg-gray-200 dark:bg-gray-700">
              {(first.displayName?.[0] ?? "U").toUpperCase()}
            </span>
          )}

          <span className="absolute -bottom-1 -right-1 text-lg md:text-2xl drop-shadow">
            🎉
          </span>
        </button>

        <div className="flex-1 md:flex-none text-left md:text-center">
          <span className="block text-lg md:text-4xl font-semibold leading-tight">
            🎉 Gratulerer med dagen {first.displayName}!
          </span>
          <p className="mt-1 text-sm md:text-xl text-neutral-700 dark:text-neutral-300">
            Trykk for å gi dem en gratulasjon!
          </p>
        </div>
      </Link>
    </div>
  );
}
