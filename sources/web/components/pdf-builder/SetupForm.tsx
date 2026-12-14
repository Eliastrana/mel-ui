"use client";

import type { ReactNode } from "react";
import {
  pdfBuilderPalettes,
  pdfBuilderTemplates,
  type PdfSetupInput,
} from "@/lib/pdfBuilder";
import { PLACEMENTS, Segmented, SIZES, UploadButton } from "./SidePanel";

const HINTS: Record<string, string> = {
  poster:
    "Tom linje gir nytt avsnitt. Linjer som starter med - blir punktliste.",
  "info-sheet":
    "Tom linje gir nytt avsnitt. Linjer som starter med - blir punktliste.",
  instruction: "Skriv ett steg per linje, så nummereres de.",
  program: "Start linjen med klokkeslett, f.eks. 12.00 Oppmøte.",
};

const input =
  "w-full rounded-xl border border-neutral-300 bg-white px-3 py-3 text-base text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

function choice(active: boolean) {
  return active
    ? "border-neutral-900 ring-2 ring-neutral-900/20 dark:border-white dark:ring-white/30"
    : "border-neutral-200 hover:border-neutral-400 dark:border-neutral-700";
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

export default function SetupForm({
  value,
  onChange,
  presetImages,
  onCreate,
  onContinue,
}: {
  value: PdfSetupInput;
  onChange: (change: Partial<PdfSetupInput>) => void;
  presetImages: { url: string; label: string; thumbnail?: string }[];
  onCreate: () => void;
  /** Leave out when there is no earlier draft. */
  onContinue?: () => void;
}) {
  const uploaded =
    value.imageUrl && !presetImages.some((item) => item.url === value.imageUrl)
      ? value.imageUrl
      : null;

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 pb-16 pt-28 text-neutral-900 dark:text-neutral-100 sm:pt-32">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Plakatbygger</h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Fyll inn, så setter vi opp siden. Du kan endre alt etterpå.
          </p>
        </div>
        {onContinue && (
          <button
            type="button"
            onClick={onContinue}
            className="rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-medium dark:border-neutral-700"
          >
            Fortsett på forrige utkast
          </button>
        )}
      </div>

      <form
        className="space-y-7"
        onSubmit={(event) => {
          event.preventDefault();
          onCreate();
        }}
      >
        <Group title="Mal">
          <div className="grid gap-2 sm:grid-cols-4">
            {pdfBuilderTemplates
              .filter((template) => template.id !== "blank")
              .map((template) => (
                <button
                  key={template.id}
                  type="button"
                  aria-pressed={value.templateId === template.id}
                  onClick={() =>
                    onChange({
                      templateId: template.id,
                      imageSize: template.id === "poster" ? "large" : "medium",
                    })
                  }
                  className={`rounded-xl border p-3 text-left transition ${choice(value.templateId === template.id)}`}
                >
                  <span className="block text-sm font-semibold">
                    {template.name}
                  </span>
                  <span className="mt-1 block text-xs text-neutral-600 dark:text-neutral-400">
                    {template.description}
                  </span>
                </button>
              ))}
          </div>
        </Group>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Tittel</span>
          <input
            value={value.title}
            onChange={(event) => onChange({ title: event.target.value })}
            className={input}
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Ingress</span>
          <input
            value={value.ingress}
            onChange={(event) => onChange({ ingress: event.target.value })}
            placeholder="F.eks. dato og sted"
            className={input}
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Beskrivelse</span>
          <textarea
            value={value.description}
            onChange={(event) => onChange({ description: event.target.value })}
            rows={7}
            className={input}
          />
          <span className="mt-1 block text-xs text-neutral-600 dark:text-neutral-400">
            {HINTS[value.templateId]}
          </span>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Bunntekst</span>
          <textarea
            value={value.footer}
            onChange={(event) => onChange({ footer: event.target.value })}
            rows={2}
            placeholder="Valgfritt, f.eks. kontaktinfo"
            className={input}
          />
        </label>

        <Group title="Bilde">
          <div className="grid max-h-72 grid-cols-3 content-start gap-2 overflow-y-auto p-1 sm:grid-cols-6">
            <button
              type="button"
              aria-pressed={!value.imageUrl}
              onClick={() => onChange({ imageUrl: null })}
              className={`aspect-square rounded-lg border text-xs font-medium ${choice(!value.imageUrl)}`}
            >
              Uten bilde
            </button>
            {[
              ...(uploaded
                ? [{ url: uploaded, label: "Eget bilde", thumbnail: uploaded }]
                : []),
              ...presetImages,
            ].map((image) => (
              <button
                key={image.url}
                type="button"
                title={image.label}
                aria-label={image.label}
                aria-pressed={value.imageUrl === image.url}
                onClick={() => onChange({ imageUrl: image.url })}
                className={`aspect-square overflow-hidden rounded-lg border ${choice(value.imageUrl === image.url)}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.thumbnail ?? image.url}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
          <UploadButton
            label="Last opp eget bilde"
            maxSize={1600}
            type="image/jpeg"
            onImage={(imageUrl) => onChange({ imageUrl })}
          />
          {value.imageUrl && (
            <>
              <Segmented
                options={PLACEMENTS}
                value={value.imagePlacement}
                onChange={(imagePlacement) => onChange({ imagePlacement })}
              />
              {value.imagePlacement !== "background" && (
                <Segmented
                  options={SIZES}
                  value={value.imageSize}
                  onChange={(imageSize) => onChange({ imageSize })}
                />
              )}
            </>
          )}
        </Group>

        <Group title="Farge">
          <div className="grid grid-cols-4 gap-2">
            {pdfBuilderPalettes.map((palette) => (
              <button
                key={palette.id}
                type="button"
                aria-pressed={value.paletteId === palette.id}
                onClick={() => onChange({ paletteId: palette.id })}
                className={`rounded-xl border p-2 text-sm font-medium ${choice(value.paletteId === palette.id)}`}
              >
                <span
                  className="mb-2 block h-8 rounded-lg"
                  style={{
                    background: `linear-gradient(135deg, ${palette.accent} 50%, ${palette.accentSoft} 50%)`,
                  }}
                />
                {palette.name}
              </button>
            ))}
          </div>
        </Group>

        <button
          type="submit"
          className="w-full rounded-full bg-neutral-900 px-6 py-4 text-base font-semibold text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          Lag siden
        </button>
      </form>
    </main>
  );
}
