// components/history/HistoryPageClient.tsx
"use client";

import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  subscribeHistoryEntries,
  type HistoryEntry,
  historyCategoryLabel,
  deleteHistoryEntry,
} from "@/lib/history";
import NewHistoryEntryModal from "./NewHistoryEntryModal";
import EditHistoryEntryModal from "./EditHistoryEntryModal";
import DeleteHistoryEntryModal from "./DeleteHistoryEntryModal";
import { useAuth } from "@/components/auth/AuthProvider";

// SwipeCarousel som du allerede har
function SwipeCarousel({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    touchEndX.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    touchEndX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current == null || touchEndX.current == null) return;
    const delta = touchEndX.current - touchStartX.current;
    const threshold = 40;

    if (Math.abs(delta) > threshold) {
      if (delta < 0 && index < images.length - 1) {
        setIndex((i) => i + 1);
      } else if (delta > 0 && index > 0) {
        setIndex((i) => i - 1);
      }
    }

    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <div className="mt-3 sm:hidden">
      <div
        className="relative w-full overflow-hidden rounded-md border border-neutral-200 dark:border-neutral-700"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {images.map((url, idx) => (
            <div key={idx} className="relative h-64 w-full flex-shrink-0">
              <Image
                src={url}
                alt={`${title} – bilde ${idx + 1}`}
                fill
                sizes="100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {images.length > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1">
            {images.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 w-1.5 rounded-full ${
                  i === index
                    ? "bg-neutral-900 dark:bg-neutral-100"
                    : "bg-neutral-400/60 dark:bg-neutral-600"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function HistoryPageClient() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<HistoryEntry | null>(null);

  // 👇 ny state for sletting
  const [deleteTarget, setDeleteTarget] = useState<HistoryEntry | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const { user } = useAuth();

  useEffect(() => {
    const unsub = subscribeHistoryEntries(setEntries);
    return () => unsub();
  }, []);

  const handleEditClick = (entry: HistoryEntry) => {
    setEditEntry(entry);
    setEditOpen(true);
  };

  // I stedet for window.confirm:
  const handleDeleteClick = (entry: HistoryEntry) => {
    setDeleteTarget(entry);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      setDeleteBusy(true);
      await deleteHistoryEntry(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Kunne ikke slette innlegget. Prøv igjen.";
      alert(msg);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleCloseDelete = () => {
    if (deleteBusy) return;
    setDeleteTarget(null);
  };

  const handleCloseEdit = () => {
    setEditOpen(false);
    setEditEntry(null);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 pt-40 pb-20">
      <header className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400">
            Historie
          </p>
          <h1 className="mt-2 text-4xl font-semibold text-neutral-900 dark:text-neutral-50">
            Ta en tidsreise gjennom øyas fortid
          </h1>
          <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300 max-w-xl">
            Her inviterer vi dere til å legge inn gamle bilder og historier fra
            øya vår.
          </p>
        </div>

        {user && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center rounded-xl bg-blue-900 px-5 py-2.5 text-sm font-medium text-white shadow-md transition-colors hover:bg-blue-800"
          >
            + Ny historie
          </button>
        )}
      </header>

      {/* Timeline wrapper */}
      <section className="relative mt-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-0 bottom-0 w-px bg-neutral-200 dark:bg-neutral-700"
        />

        {entries.length === 0 ? (
          <p className="pl-10 text-sm text-neutral-500 dark:text-neutral-400">
            Ingen historiske innlegg ennå.
          </p>
        ) : (
          <div className="space-y-6">
            {entries.map((entry) => {
              const year =
                entry.dato && entry.dato.length >= 4
                  ? entry.dato.slice(0, 4)
                  : "Ukjent";

              const count = entry.bildeUrls.length;
              let desktopCols = "";
              if (count === 1) desktopCols = "sm:grid-cols-1";
              else if (count === 2) desktopCols = "sm:grid-cols-2";
              else if (count >= 3) desktopCols = "sm:grid-cols-3";

              const isOwner = user != null && entry.eierId === user.uid;

              return (
                <article key={entry.id} className="relative flex gap-4 pl-10">
                  <div
                    aria-hidden="true"
                    className="absolute left-[0.65rem] top-6 h-3 w-3 rounded-full border border-neutral-400 bg-neutral-50 dark:border-neutral-600 dark:bg-neutral-900"
                  />

                  <div className="flex-1 rounded-lg p-4 text-sm">
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                          {year}-tallet
                        </span>
                        <span className="text-xs text-neutral-500 dark:text-neutral-400">
                          {historyCategoryLabel[entry.kategori]}
                        </span>
                      </div>

                      {isOwner && (
                        <div className="flex gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() => handleEditClick(entry)}
                            className="underline text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-neutral-100"
                          >
                            Rediger
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(entry)}
                            className="underline text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                          >
                            Slett
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Tittel lenket til slug-side */}
                    <h2 className="text-xl md:text-3xl text-neutral-900 dark:text-neutral-50">
                      <Link
                        href={`/historie/${entry.id}`}
                        className="hover:underline"
                      >
                        {entry.tittel}
                      </Link>
                    </h2>

                    <p className="md:mt-2 md:text-base leading-relaxed text-neutral-700 dark:text-neutral-200">
                      {entry.beskrivelse}
                    </p>

                    {count > 0 && (
                      <>
                        <SwipeCarousel
                          images={entry.bildeUrls}
                          title={entry.tittel}
                        />

                        <div className="mt-3 hidden sm:block">
                          <div className={`grid gap-2 ${desktopCols}`}>
                            {entry.bildeUrls.map((url, idx) => (
                              <div
                                key={idx}
                                className="relative aspect-[4/3] overflow-hidden rounded-md border border-neutral-200 dark:border-neutral-700"
                              >
                                <Link
                                  href={`/historie/${entry.id}`}
                                  className="inline-flex items-center text-xs font-medium text-blue-900 hover:text-blue-700 dark:text-blue-300 dark:hover:text-blue-200"
                                >
                                  <Image
                                    src={url}
                                    alt={`${entry.tittel} – bilde ${idx + 1}`}
                                    fill
                                    sizes="(min-width: 768px) 33vw, 100vw"
                                    className="object-cover"
                                  />
                                </Link>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <NewHistoryEntryModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />

      <EditHistoryEntryModal
        isOpen={editOpen}
        onClose={handleCloseEdit}
        entry={editEntry}
      />

      <DeleteHistoryEntryModal
        isOpen={!!deleteTarget}
        onClose={handleCloseDelete}
        onConfirm={handleConfirmDelete}
        entry={deleteTarget}
        busy={deleteBusy}
      />
    </main>
  );
}
