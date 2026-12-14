// components/carpool/CarpoolEditModal.tsx
"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  CARPOOL_PLACES,
  type CarpoolPlace,
  type CarpoolTrip,
  updateCarpoolTrip,
} from "@/lib/carpool";
import AnimatedModal from "@/components/ui/AnimatedModal";

type CarpoolEditModalProps = {
  isOpen: boolean;
  onClose: () => void;
  trip: CarpoolTrip | null;
  onUpdated?: () => void;
};

export default function CarpoolEditModal({
                                           isOpen,
                                           onClose,
                                           trip,
                                           onUpdated,
                                         }: CarpoolEditModalProps) {
  const [from, setFrom] = useState<CarpoolPlace | "">("");
  const [to, setTo] = useState<CarpoolPlace | "">("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [seats, setSeats] = useState<number>(3);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const arrivalOptions = CARPOOL_PLACES.filter((p) => p !== from);

  const inputClasses =
      "w-full rounded-xl border border-gray-300 px-3 py-2 text-sm " +
      "focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 " +
      "bg-white text-gray-900 placeholder:text-gray-400 " +
      "dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500";

  // When modal opens / trip changes → fill fields
  useEffect(() => {
    if (!isOpen || !trip) return;

    setFrom(trip.from);
    setTo(trip.to);
    setDate(trip.date);
    setTime(trip.time);
    setArrivalTime(trip.arrivalTime ?? "");
    setSeats(trip.seats ?? 3);
    setNote(trip.note ?? "");
    setError(null);
    setSubmitting(false);
  }, [isOpen, trip]);

  function resetForm() {
    setError(null);
    setSubmitting(false);
  }

  function handleClose() {
    if (submitting) return;
    resetForm();
    onClose();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!trip) return;

    setError(null);

    if (!from || !to) {
      setError("Velg både avreisested og destinasjon.");
      return;
    }

    if (from === to) {
      setError("Avreisested og destinasjon kan ikke være det samme.");
      return;
    }

    if (!date) {
      setError("Velg dato for turen.");
      return;
    }

    if (!time) {
      setError("Velg tidspunkt for avreise.");
      return;
    }

    if (!arrivalTime) {
      setError("Velg tidspunkt for ankomst.");
      return;
    }

    if (seats < 1) {
      setError("Antall plasser må være minst 1.");
      return;
    }

    try {
      setSubmitting(true);

      await updateCarpoolTrip({
        id: trip.id,
        from: from as CarpoolPlace,
        to: to as CarpoolPlace,
        date,
        time,
        arrivalTime,
        seats,
        note,
      });

      if (onUpdated) onUpdated();
      resetForm();
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message ?? "Kunne ikke oppdatere tur. Prøv igjen.");
    } finally {
      setSubmitting(false);
    }
  }

  // NOTE: don't early return on !isOpen if you want exit animation.
  // We still block rendering if trip is null, because the form needs data.
  return (
      <AnimatedModal
          isOpen={isOpen && !!trip}
          onClose={handleClose}
          title="Rediger samkjøring"
          description="Oppdater tidspunkt, plasser eller rute for turen din."
          maxWidthClassName="max-w-xl"
          disableCloseWhile={submitting}
      >
        {!trip ? null : (
            <>
              {error && (
                  <div className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-900/30 dark:text-red-200">
                    {error}
                  </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Fra / til */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
                      Fra
                    </label>
                    <select
                        value={from}
                        onChange={(e) => {
                          const v = e.target.value as CarpoolPlace | "";
                          setFrom(v);
                          if (v && v === to) setTo("");
                        }}
                        className={inputClasses}
                    >
                      <option value="">Velg avreisested</option>
                      {CARPOOL_PLACES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
                      Til
                    </label>
                    <select
                        value={to}
                        onChange={(e) => setTo(e.target.value as CarpoolPlace | "")}
                        className={inputClasses}
                    >
                      <option value="">Velg destinasjon</option>
                      {arrivalOptions.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Dato */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
                    Dato
                  </label>
                  <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="max-w-xs rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 dark:border-neutral-700 dark:bg-neutral-900"
                  />
                </div>

                {/* Tid + plasser */}
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
                      Avreise
                    </label>
                    <input
                        type="time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className={inputClasses}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
                      Ankomst
                    </label>
                    <input
                        type="time"
                        value={arrivalTime}
                        onChange={(e) => setArrivalTime(e.target.value)}
                        className={inputClasses}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
                      Ledige plasser
                    </label>
                    <input
                        type="number"
                        min={1}
                        max={8}
                        value={seats}
                        onChange={(e) =>
                            setSeats(
                                Number.isNaN(Number(e.target.value))
                                    ? 1
                                    : Number(e.target.value),
                            )
                        }
                        className="w-24 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 dark:border-neutral-700 dark:bg-neutral-900"
                    />
                  </div>
                </div>

                {/* Coverbilde-info */}
                <div className="space-y-1 rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:bg-neutral-800/70 dark:text-neutral-200">
                  <p className="font-medium">Coverbilde</p>
                  <p>
                    Coverbildet kan ikke endres her ennå. Slett turen og opprett en
                    ny hvis du vil bytte bilde.
                  </p>
                </div>

                {/* Tilleggsinfo */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
                    Tilleggsinfo (valgfritt)
                  </label>
                  <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={3}
                      placeholder="F.eks. hvor du plukker opp folk, om det er plass til bagasje, etc."
                      className={inputClasses}
                  />
                </div>

                {/* Actions */}
                <div className="mt-4 flex justify-end gap-3">
                  <button
                      type="button"
                      onClick={handleClose}
                      disabled={submitting}
                      className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    Avbryt
                  </button>
                  <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-xl bg-blue-900 px-5 py-2 text-sm font-medium text-white shadow-md transition-colors hover:bg-blue-800 disabled:opacity-60"
                  >
                    {submitting ? "Lagrer..." : "Oppdater tur"}
                  </button>
                </div>
              </form>
            </>
        )}
      </AnimatedModal>
  );
}
