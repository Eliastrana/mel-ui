// components/carpool/CarpoolCreateModal.tsx
"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  CARPOOL_PLACES,
  type CarpoolPlace,
  createCarpoolTrip,
} from "@/lib/carpool";
import AnimatedModal from "@/components/ui/AnimatedModal";

type CarpoolCreateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
};

type DateMode = "single" | "week";

export default function CarpoolCreateModal({
                                             isOpen,
                                             onClose,
                                             onCreated,
                                           }: CarpoolCreateModalProps) {
  const [from, setFrom] = useState<CarpoolPlace | "">("");
  const [to, setTo] = useState<CarpoolPlace | "">("");


  const [dateMode, setDateMode] = useState<DateMode>("single");
  const [date, setDate] = useState("");
  const [selectedDates, setSelectedDates] = useState<string[]>([]);

  const [time, setTime] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [seats, setSeats] = useState<number>(3);
  const [note, setNote] = useState("");
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const arrivalOptions = CARPOOL_PLACES.filter((p) => p !== from);

  const inputClasses =
      "w-full rounded-xl border border-gray-300 px-3 py-2 text-sm " +
      "focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 " +
      "bg-white text-gray-900 placeholder:text-gray-400 " +
      "dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500";

  // Neste 7 dager (inkl i dag)
  const upcomingWeekDays = useMemo(() => {
    const days: { value: string; label: string }[] = [];
    const today = new Date();

    for (let i = 0; i < 7; i++) {
      const d = new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate() + i,
      );
      const value = d.toISOString().slice(0, 10); // YYYY-MM-DD
      const label = d.toLocaleDateString("nb-NO", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
      });
      days.push({ value, label });
    }
    return days;
  }, []);

  function toggleSelectedDate(value: string) {
    setSelectedDates((prev) =>
        prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    );
  }

  function resetForm() {
    setFrom("");
    setTo("");
    setDate("");
    setSelectedDates([]);
    setDateMode("single");
    setTime("");
    setArrivalTime("");
    setSeats(3);
    setNote("");
    setCoverImageFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setError(null);
  }

  function handleClose() {
    if (submitting) return;
    resetForm();
    onClose();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setCoverImageFile(null);
      setPreviewUrl(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Filen må være et bilde.");
      return;
    }

    setCoverImageFile(file);
    setError(null);

    const url = URL.createObjectURL(file);
    setPreviewUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return url;
    });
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

    if (dateMode === "single") {
      if (!date) {
        setError("Velg dato for turen.");
        return;
      }
    } else {
      if (selectedDates.length === 0) {
        setError("Velg minst én dag i den kommende uka.");
        return;
      }
    }

    if (!time) {
      setError("Velg tidspunkt for avreise.");
      return;
    }

    if (!arrivalTime) {
      setError("Velg tidspunkt for ankomst.");
      return;
    }

    if (!coverImageFile) {
      setError("Last opp et coverbilde for turen.");
      return;
    }

    if (seats < 1) {
      setError("Antall plasser må være minst 1.");
      return;
    }

    try {
      setSubmitting(true);

      if (dateMode === "single") {
        await createCarpoolTrip({
          from,
          to,
          date,
          time,
          arrivalTime,
          seats,
          note,
          coverImageFile,
        });
      } else {
        for (const d of selectedDates) {
          await createCarpoolTrip({
            from,
            to,
            date: d,
            time,
            arrivalTime,
            seats,
            note,
            coverImageFile,
          });
        }
      }

      if (onCreated) onCreated();
      resetForm();
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message ?? "Kunne ikke opprette tur. Prøv igjen.");
    } finally {
      setSubmitting(false);
    }
  }

  // NOTE: don't do `if (!isOpen) return null;` if you want exit animation
  return (
      <AnimatedModal
          isOpen={isOpen}
          onClose={handleClose}
          title="Ny samkjøring"
          description="Del en tur du skal kjøre, så kan andre henge seg på."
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

          {/* Dato-modus */}
          <div className="space-y-2">
            <div className="flex flex-col">
              <label className="mb-2 text-xs font-medium text-gray-700 dark:text-gray-200">
                Når skal du kjøre?
              </label>
              <div className="inline-flex gap-2 rounded-full bg-gray-100 p-1 text-xs dark:bg-neutral-800">
                <button
                    type="button"
                    onClick={() => setDateMode("single")}
                    className={`flex-1 rounded-full px-3 py-1 font-medium ${
                        dateMode === "single"
                            ? "bg-white text-gray-900 shadow-sm dark:bg-neutral-900 dark:text-white"
                            : "text-gray-600 dark:text-gray-300"
                    }`}
                >
                  Kun én dag
                </button>
                <button
                    type="button"
                    onClick={() => setDateMode("week")}
                    className={`flex-1 rounded-full px-3 py-1 font-medium ${
                        dateMode === "week"
                            ? "bg-white text-gray-900 shadow-sm dark:bg-neutral-900 dark:text-white"
                            : "text-gray-600 dark:text-gray-300"
                    }`}
                >
                  Flere dager denne uka
                </button>
              </div>
            </div>

            {dateMode === "single" ? (
                <div className="flex flex-col space-y-1">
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
            ) : (
                <div className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs dark:border-gray-700 dark:bg-neutral-900/60">
                  <div className="mb-1 flex items-center justify-between">
                <span className="font-medium text-gray-700 dark:text-gray-200">
                  Velg dager i kommende uke
                </span>
                    <div className="flex gap-2">
                      <button
                          type="button"
                          onClick={() =>
                              setSelectedDates(upcomingWeekDays.map((d) => d.value))
                          }
                          className="rounded-full bg-blue-100 px-2 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-200 dark:bg-blue-900/40 dark:text-blue-100"
                      >
                        Hele uka
                      </button>
                      <button
                          type="button"
                          onClick={() => setSelectedDates([])}
                          className="rounded-full bg-gray-100 px-2 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-200 dark:bg-neutral-800 dark:text-gray-200"
                      >
                        Nullstill
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {upcomingWeekDays.map((d) => {
                      const checked = selectedDates.includes(d.value);
                      return (
                          <label
                              key={d.value}
                              className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-[11px] ${
                                  checked
                                      ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/40"
                                      : "border-gray-200 bg-white dark:border-gray-700 dark:bg-neutral-900"
                              }`}
                          >
                            <span>{d.label}</span>
                            <input
                                type="checkbox"
                                className="h-3 w-3"
                                checked={checked}
                                onChange={() => toggleSelectedDate(d.value)}
                            />
                          </label>
                      );
                    })}
                  </div>
                </div>
            )}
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
                          Number.isNaN(Number(e.target.value)) ? 1 : Number(e.target.value),
                      )
                  }
                  className="w-24 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
          </div>

          {/* Coverbilde */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-700 dark:text-gray-200">
              Coverbilde
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center text-sm text-gray-600 transition-colors hover:border-blue-900 hover:bg-blue-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-blue-400 dark:hover:bg-neutral-800">
            <span className="mb-1 font-medium">
              Klikk for å laste opp et bilde
            </span>
              <span className="text-xs text-gray-500 dark:text-neutral-400">
              PNG eller JPG, maks ca. 10 MB
            </span>
              <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
              />
            </label>

            {previewUrl && (
                <div className="mt-2 space-y-2">
                  <div className="h-40 overflow-hidden rounded-xl border border-gray-200 dark:border-neutral-700">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={previewUrl}
                        alt="Forhåndsvisning"
                        className="h-full w-full object-cover"
                    />
                  </div>
                  <button
                      type="button"
                      onClick={() => {
                        if (previewUrl) URL.revokeObjectURL(previewUrl);
                        setPreviewUrl(null);
                        setCoverImageFile(null);
                      }}
                      className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                  >
                    Fjern bilde
                  </button>
                </div>
            )}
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
              {submitting ? "Lagrer..." : "Publiser tur(er)"}
            </button>
          </div>
        </form>
      </AnimatedModal>
  );
}
