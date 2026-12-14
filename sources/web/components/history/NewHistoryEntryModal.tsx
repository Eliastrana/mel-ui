// components/history/NewHistoryEntryModal.tsx
"use client";

import AnimatedModal from "@/components/ui/AnimatedModal";
import React, {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebaseClient";
import {
  createHistoryEntry,
  historyCategories,
  historyCategoryLabel,
  type HistoryCategory,
} from "@/lib/history";
import DateField from "@/components/ui/DateField";

type NewHistoryModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export default function NewHistoryEntryModal({
  isOpen,
  onClose,
}: NewHistoryModalProps) {
  const [tittel, setTittel] = useState("");
  const [beskrivelse, setBeskrivelse] = useState("");
  const [dato, setDato] = useState(""); // "YYYY-MM-DD"
  const [kategori, setKategori] = useState<HistoryCategory>("SKAGEN");
  const [bilder, setBilder] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [feil, setFeil] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const resetForm = useCallback(() => {
    setTittel("");
    setBeskrivelse("");
    setDato("");
    setKategori("SKAGEN");
    setBilder([]);
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    setPreviewUrls([]);
    setFeil(null);
  }, [previewUrls]);

  // components/history/NewHistoryEntryModal.tsx

  const handleFilesChange = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) {
      return;
    }

    // Nye filer fra input
    const incoming = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/"),
    );

    // Hvor mange kan vi fortsatt legge til (maks 3 totalt)
    const spaceLeft = Math.max(0, 3 - bilder.length);
    const toAdd = incoming.slice(0, spaceLeft);

    if (toAdd.length === 0) {
      // Ingen plass igjen
      e.target.value = "";
      return;
    }

    const nextFiles = [...bilder, ...toAdd];

    // Rydd opp gamle URLs og lag nye for hele lista
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    const nextUrls = nextFiles.map((f) => URL.createObjectURL(f));

    setBilder(nextFiles);
    setPreviewUrls(nextUrls);
    setFeil(null);

    // Reset input så man kan velge samme fil på nytt hvis ønsket
    e.target.value = "";
  };

  const handleRemoveImage = (index: number) => {
    setBilder((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => {
      const url = prev[index];
      if (url) URL.revokeObjectURL(url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeil(null);

    if (!tittel.trim()) {
      setFeil("Tittel må fylles ut.");
      return;
    }
    if (!beskrivelse.trim()) {
      setFeil("Beskrivelse må fylles ut.");
      return;
    }
    if (!dato) {
      setFeil("Dato må fylles ut.");
      return;
    }

    try {
      setIsSubmitting(true);
      await createHistoryEntry({
        tittel: tittel.trim(),
        beskrivelse: beskrivelse.trim(),
        dato,
        kategori,
        bilder,
      });
      resetForm();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Kunne ikke lagre innlegget. Prøv igjen.";
      setFeil(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  const renderContent = () => {
    if (!authReady) {
      return (
        <div className="flex flex-col items-center justify-center py-10">
          <p className="text-sm text-neutral-600 dark:text-neutral-200">
            Laster inn...
          </p>
        </div>
      );
    }

    if (!currentUser) {
      return (
        <div className="flex flex-col items-start gap-4 py-4">
          <p className="text-sm text-neutral-800 dark:text-neutral-100">
            Du må være innlogget for å legge inn historiske innlegg.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl bg-[#0e6b63] px-5 py-2 text-sm font-medium text-white shadow-md transition-colors hover:bg-[#0b5a53]"
            >
              Gå til innlogging
            </Link>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-full bg-[#d9ece4] px-5 py-2.5 text-sm font-semibold text-[#0e6b63] transition-colors hover:bg-[#cbe4da] disabled:opacity-60 dark:bg-[#153a37] dark:text-[#7cc4b6]"
            >
              Avbryt
            </button>
          </div>
        </div>
      );
    }

    return (
      <>
        {feil && (
          <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
            {feil}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tittel */}
          <div className="space-y-1">
            <label className="text-sm font-medium">Tittel</label>
            <input
              type="text"
              value={tittel}
              onChange={(e) => setTittel(e.target.value)}
              placeholder="F.eks. Skoleveien på 60-tallet"
              className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-[#0e6b63] focus:outline-none focus:ring-1 focus:ring-[#0e6b63] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
            />
          </div>

          {/* Dato */}
          <div className="space-y-1">
            <DateField
              label="Dato"
              value={dato}
              onChange={setDato}
              required
              helpText=""
            />
          </div>

          {/* Kategori */}
          <div className="space-y-1">
            <label className="text-sm font-medium">Sted</label>
            <div className="flex flex-wrap gap-2 w-full">
              {historyCategories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setKategori(c)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    kategori === c
                      ? "border-[#0e6b63] bg-[#0e6b63] text-white"
                      : "border-neutral-300 bg-white text-neutral-900 hover:border-[#0e6b63] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                  }`}
                >
                  {historyCategoryLabel[c]}
                </button>
              ))}
            </div>
          </div>

          {/* Beskrivelse */}
          <div className="space-y-1">
            <label className="text-sm font-medium">Beskrivelse</label>
            <textarea
              value={beskrivelse}
              onChange={(e) => setBeskrivelse(e.target.value)}
              rows={4}
              placeholder="Fortell historien så godt du kan..."
              className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-[#0e6b63] focus:outline-none focus:ring-1 focus:ring-[#0e6b63] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
            />
          </div>

          {/* Bilder */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Bilder (opptil 3)</label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-6 text-center text-sm text-neutral-700 transition-colors hover:border-[#0e6b63] hover:bg-blue-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-blue-400 dark:hover:bg-neutral-800">
              <span className="mb-1 font-medium">
                Klikk for å laste opp bilder
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                PNG eller JPG, maks 3 bilder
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
                      onClick={() => handleRemoveImage(idx)}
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
              {isSubmitting ? "Lagrer..." : "Publiser innlegg"}
            </button>
          </div>
        </form>
      </>
    );
  };

  return (
    <AnimatedModal isOpen={isOpen} onClose={handleClose} title="Nytt historisk innlegg" maxWidthClassName="max-w-lg">
          {renderContent()}
    </AnimatedModal>
  );
}
