// components/ui/DateField.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

type DateFieldProps = {
  label?: string;
  value: string; // "YYYY-MM-DD" (vi bruker år + -01-01 internt)
  onChange: (value: string) => void;
  id?: string;
  required?: boolean;
  helpText?: string;
};

// Hent tiårs-start fra value (år -> nærmeste tiår nedover)
function getDecadeFromValue(value: string): number | null {
  if (!value) return null;
  const year = Number(value.slice(0, 4));
  if (!year || Number.isNaN(year)) return null;
  return Math.floor(year / 10) * 10;
}

// Formater "1960" -> "1960-tallet"
function formatDecadeLabel(decade: number): string {
  return `${decade}-tallet`;
}

export default function DateField({
  label = "Tiår",
  value,
  onChange,
  id,
  required,
  helpText,
}: DateFieldProps) {
  const inputId = id ?? "date-field";
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedDecade = useMemo(() => getDecadeFromValue(value), [value]);

  // Generer liste med tiår (f.eks. 2020, 2010, 2000, ... 1820)
  const decades = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const currentDecade = Math.floor(currentYear / 10) * 10;
    const minDecade = 1820; // juster hvis du vil lenger tilbake

    const list: number[] = [];
    for (let d = currentDecade; d >= minDecade; d -= 10) {
      list.push(d);
    }
    return list;
  }, []);

  // Lukk på klikk utenfor
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const formatted = useMemo(() => {
    if (selectedDecade == null) return "";
    return formatDecadeLabel(selectedDecade);
  }, [selectedDecade]);

  const handleSelectDecade = (decade: number) => {
    // Lagre som YYYY-01-01, så regexen i Firestore fortsatt matcher
    const iso = `${decade}-01-01`;
    onChange(iso);
    setOpen(false);
  };

  return (
    <div className="space-y-1" ref={containerRef}>
      <label
        htmlFor={inputId}
        className="text-sm font-medium text-neutral-800 dark:text-neutral-100"
      >
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>

      {/* Trigger-knapp */}
      <button
        id={inputId}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded-xl border border-neutral-300 bg-white px-3 py-2 text-left text-sm text-neutral-900 shadow-sm outline-none transition hover:border-neutral-400 focus:border-blue-900 focus:ring-1 focus:ring-blue-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
      >
        <span
          className={formatted ? "" : "text-neutral-400 dark:text-neutral-500"}
        >
          {formatted || "Velg tiår"}
        </span>
        <span className="ml-2 text-neutral-400 dark:text-neutral-500 text-sm">
          📅
        </span>
      </button>

      {helpText && (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {helpText}
        </p>
      )}

      {/* Popover med tiår */}
      {open && (
        <div className="mt-2 w-full rounded-2xl border border-neutral-200 bg-white p-3 text-xs shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
          <p className="mb-2 text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
            Velg omtrent hvilket tiår dette skjedde i.
          </p>

          <div className="max-h-64 overflow-y-auto">
            <div className="grid grid-cols-3 gap-2">
              {decades.map((decade) => {
                const isSelected = decade === selectedDecade;
                return (
                  <button
                    key={decade}
                    type="button"
                    onClick={() => handleSelectDecade(decade)}
                    className={[
                      "rounded-full px-3 py-1 text-xs transition border",
                      isSelected
                        ? "bg-blue-900 text-white border-blue-900"
                        : "border-neutral-300 bg-white text-neutral-800 hover:border-blue-900 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-blue-400 dark:hover:bg-neutral-800",
                    ].join(" ")}
                  >
                    {formatDecadeLabel(decade)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
