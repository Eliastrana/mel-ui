// components/history/EditHistoryEntryModal.tsx
"use client";

import AnimatedModal from "@/components/ui/AnimatedModal";
import React, { useEffect, useState, type FormEvent, ChangeEvent } from "react";
import {
  type HistoryEntry,
  historyCategories,
  historyCategoryLabel,
  updateHistoryEntry,
  type HistoryCategory,
} from "@/lib/history";
import DateField from "@/components/ui/DateField";

type EditHistoryEntryModalProps = {
  isOpen: boolean;
  onClose: () => void;
  entry: HistoryEntry | null;
};

export default function EditHistoryEntryModal({
  isOpen,
  onClose,
  entry,
}: EditHistoryEntryModalProps) {
  const [tittel, setTittel] = useState("");
  const [beskrivelse, setBeskrivelse] = useState("");
  const [dato, setDato] = useState("");
  const [kategori, setKategori] = useState<HistoryCategory>("SKAGEN");
  const [feil, setFeil] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nyeBilder, setNyeBilder] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen || !entry) return;
    setTittel(entry.tittel);
    setBeskrivelse(entry.beskrivelse);
    setDato(entry.dato ?? "");
    setKategori(entry.kategori);
    setFeil(null);
  }, [isOpen, entry]);

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  // components/history/EditHistoryEntryModal.tsx

  const handleFilesChange = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) {
      return;
    }

    const incoming = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/"),
    );

    const spaceLeft = Math.max(0, 3 - nyeBilder.length);
    const toAdd = incoming.slice(0, spaceLeft);

    if (toAdd.length === 0) {
      e.target.value = "";
      return;
    }

    const nextFiles = [...nyeBilder, ...toAdd];

    // Rydd opp gamle URLs
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    const nextUrls = nextFiles.map((f) => URL.createObjectURL(f));

    setNyeBilder(nextFiles);
    setPreviewUrls(nextUrls);
    setFeil(null);

    e.target.value = "";
  };

  const handleRemoveNewImage = (index: number) => {
    setNyeBilder((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => {
      const url = prev[index];
      if (url) URL.revokeObjectURL(url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!entry) return;

    setFeil(null);

    if (!tittel.trim()) {
      setFeil("Tittel må fylles ut.");
      return;
    }
    if (!beskrivelse.trim()) {
      setFeil("Beskrivelse må fylles ut.");
      return;
    }
    if (!dato.trim()) {
      setFeil("Dato må fylles ut.");
      return;
    }

    try {
      setIsSubmitting(true);
      await updateHistoryEntry({
        id: entry.id,
        tittel: tittel.trim(),
        beskrivelse: beskrivelse.trim(),
        dato: dato.trim(),
        kategori,
        newImages: nyeBilder.length > 0 ? nyeBilder : undefined,
      });

      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Kunne ikke oppdatere innlegget. Prøv igjen.";
      setFeil(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !entry) return null;

  return (
    <AnimatedModal isOpen={isOpen} onClose={handleClose} title="Rediger historisk innlegg" maxWidthClassName="max-w-lg">
          {feil && (
            <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-100">
              {feil}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Dato */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                Dato
              </label>
              <DateField
                label="Dato"
                value={dato}
                onChange={setDato}
                required
                helpText=""
              />
            </div>

            {/* Tittel */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                Tittel
              </label>
              <input
                type="text"
                value={tittel}
                onChange={(e) => setTittel(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-[#0e6b63] focus:outline-none focus:ring-1 focus:ring-[#0e6b63] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
              />
            </div>

            {/* Beskrivelse */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                Beskrivelse
              </label>
              <textarea
                value={beskrivelse}
                onChange={(e) => setBeskrivelse(e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-[#0e6b63] focus:outline-none focus:ring-1 focus:ring-[#0e6b63] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
              />
            </div>

            {/* Kategori */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                Kategori
              </label>
              <div className="flex flex-wrap gap-2">
                {historyCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setKategori(c)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      kategori === c
                        ? "border-[#0e6b63] bg-[#0e6b63] text-white"
                        : "border-neutral-300 bg-white text-neutral-800 hover:border-[#0e6b63] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                    }`}
                  >
                    {historyCategoryLabel[c]}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Hvis du velger nye bilder under, erstatter de de gamle. Lar du
              feltet stå tomt, beholder vi dagens bilder.
            </p>

            <div className="space-y-2 mt-2">
              <label className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                Nye bilder (valgfritt, maks 3)
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-6 text-center text-sm text-neutral-700 transition-colors hover:border-[#0e6b63] hover:bg-blue-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-blue-400 dark:hover:bg-neutral-800">
                <span className="mb-1 font-medium">
                  Klikk for å velge nye bilder
                </span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  Hvis du velger bilder her, erstatter de de gamle i innlegget.
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFilesChange}
                  className="sr-only"
                />
              </label>

              {previewUrls.length > 0 && (
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {previewUrls.map((url, idx) => (
                    <div
                      key={idx}
                      className="relative aspect-[4/3] overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-700"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Forhåndsvisning ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveNewImage(idx)}
                        className="absolute right-1 top-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] text-white hover:bg-black/80"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="rounded-full bg-[#d9ece4] px-5 py-2.5 text-sm font-semibold text-[#0e6b63] transition-colors hover:bg-[#cbe4da] disabled:opacity-60 dark:bg-[#153a37] dark:text-[#7cc4b6]"
              >
                Avbryt
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full bg-[#0e6b63] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0b5a53] disabled:opacity-60 dark:bg-[#4a9c8e] dark:text-[#091e1d]"
              >
                {isSubmitting ? "Lagrer..." : "Lagre endringer"}
              </button>
            </div>
          </form>
    </AnimatedModal>
  );
}
