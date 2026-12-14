// components/carpool/CarpoolNeedCreateModal.tsx
"use client";

import { FormEvent, useEffect, useState } from "react";
import { CARPOOL_PLACES, type CarpoolPlace } from "@/lib/carpool";
import { createCarpoolNeed } from "@/lib/carpoolNeeds";
import { useAuth } from "@/components/auth/AuthProvider";
import AnimatedModal from "@/components/ui/AnimatedModal";

type CarpoolNeedCreateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
};

export default function CarpoolNeedCreateModal({
                                                 isOpen,
                                                 onClose,
                                                 onCreated,
                                               }: CarpoolNeedCreateModalProps) {
  const { user } = useAuth();

  const [from, setFrom] = useState<CarpoolPlace | "">("");
  const [to, setTo] = useState<CarpoolPlace | "">("");

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  const [seatsNeeded, setSeatsNeeded] = useState<number>(1);
  const [note, setNote] = useState("");
  const [phone, setPhone] = useState<string>(user?.phoneNumber ?? "");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const arrivalOptions = CARPOOL_PLACES.filter((p) => p !== from);

  const inputClasses =
      "w-full rounded-xl border border-gray-300 px-3 py-2 text-sm " +
      "focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 " +
      "bg-white text-gray-900 placeholder:text-gray-400 " +
      "dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500";

  // Keep phone in sync if user loads/changes
  useEffect(() => {
    setPhone((prev) => (prev.trim().length ? prev : user?.phoneNumber ?? ""));
  }, [user?.phoneNumber]);

  function resetForm() {
    setFrom("");
    setTo("");
    setDate("");
    setTime("");
    setSeatsNeeded(1);
    setNote("");
    setPhone(user?.phoneNumber ?? "");
    setError(null);
  }

  function handleClose() {
    if (submitting) return;
    resetForm();
    onClose();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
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
      setError("Velg dato.");
      return;
    }

    if (!time) {
      setError("Velg tidspunkt.");
      return;
    }

    if (seatsNeeded < 1) {
      setError("Antall personer må være minst 1.");
      return;
    }

    try {
      setSubmitting(true);

      await createCarpoolNeed({
        from: from as CarpoolPlace,
        to: to as CarpoolPlace,
        date,
        time,
        seatsNeeded,
        note,
        phoneNumber: phone.trim() || null,
      });

      if (onCreated) onCreated();
      resetForm();
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message ?? "Kunne ikke lagre forespørsel. Prøv igjen.");
    } finally {
      setSubmitting(false);
    }
  }

  // NOTE: don't do `if (!isOpen) return null;` if you want exit animation.
  return (
      <AnimatedModal
          isOpen={isOpen}
          onClose={handleClose}
          title="Jeg trenger skyss"
          description="Si fra hvor og når du trenger skyss, så kan andre tilby plass."
          maxWidthClassName="max-w-xl"
          disableCloseWhile={submitting}
      >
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
                <option value="">Velg hvor du reiser fra</option>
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

          {/* Dato + tid + personer */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
                Dato
              </label>
              <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
                Tidspunkt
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
                Hvor mange personer
              </label>
              <input
                  type="number"
                  min={1}
                  max={8}
                  value={seatsNeeded}
                  onChange={(e) =>
                      setSeatsNeeded(
                          Number.isNaN(Number(e.target.value))
                              ? 1
                              : Number(e.target.value),
                      )
                  }
                  className="w-24 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
          </div>

          {/* Telefonfelt */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
              Telefonnummer (valgfritt)
            </label>
            <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="F.eks. 900 00 000"
                className={inputClasses}
            />
            <p className="text-[11px] text-gray-500 dark:text-neutral-400">
              Dette nummeret vises i forespørselen og kan trykkes på for å ringe
              deg.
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
                placeholder="F.eks. fleksibelt tidspunkt, har med hund, mye bagasje, etc."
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
                className="rounded-xl bg-amber-600 px-5 py-2 text-sm font-medium text-white shadow-md transition-colors hover:bg-amber-700 disabled:opacity-60"
            >
              {submitting ? "Lagrer..." : "Publiser forespørsel"}
            </button>
          </div>
        </form>
      </AnimatedModal>
  );
}
