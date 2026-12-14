"use client";

import { useState, type ReactNode } from "react";
import {
  pdfBuilderPalettes,
  pdfBuilderTemplates,
  type PdfBuilderAppearance,
  type PdfBuilderTemplate,
  type PdfImagePlacement,
  type PdfImageSize,
} from "@/lib/pdfBuilder";

export const PLACEMENTS: { id: PdfImagePlacement; label: string }[] = [
  { id: "top", label: "Øverst" },
  { id: "background", label: "Bakgrunn" },
  { id: "centered", label: "Under tekst" },
];

export const SIZES: { id: PdfImageSize; label: string }[] = [
  { id: "small", label: "Lite" },
  { id: "medium", label: "Middels" },
  { id: "large", label: "Stort" },
];

const secondary =
  "rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-900 transition hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 border-b border-neutral-200 p-4 last:border-b-0 dark:border-neutral-800">
      <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T | null;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-900">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition ${
            value === option.id
              ? "bg-white text-neutral-900 dark:bg-neutral-700 dark:text-white"
              : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Scales a chosen picture down so the draft still fits in local storage. */
function readImage(file: File, maxSize: number, type: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const canvas = window.document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL(type, 0.82));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Kunne ikke lese bildet."));
    };
    image.src = url;
  });
}

export function UploadButton({
  label,
  maxSize,
  type,
  onImage,
}: {
  label: string;
  maxSize: number;
  type: "image/jpeg" | "image/png";
  onImage: (dataUrl: string) => void;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div>
      <label className={`${secondary} block cursor-pointer text-center`}>
        {label}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (event) => {
            const input = event.target;
            const file = input.files?.[0];
            if (!file) return;
            try {
              setFailed(false);
              onImage(await readImage(file, maxSize, type));
            } catch (error) {
              console.error("[PdfBuilder]", error);
              setFailed(true);
            }
            input.value = "";
          }}
        />
      </label>
      {failed && (
        <p className="mt-1 text-xs text-red-600">
          Kunne ikke lese bildet. Prøv en JPG- eller PNG-fil.
        </p>
      )}
    </div>
  );
}

export default function SidePanel({
  appearance,
  onAppearance,
  presetImages,
  customTemplates,
  onApplyTemplate,
  onSaveTemplate,
  onDeleteTemplate,
}: {
  appearance: PdfBuilderAppearance;
  onAppearance: (change: Partial<PdfBuilderAppearance>) => void;
  presetImages: { url: string; label: string; thumbnail?: string }[];
  customTemplates: PdfBuilderTemplate[];
  onApplyTemplate: (template: PdfBuilderTemplate) => void;
  onSaveTemplate: (name: string) => void;
  onDeleteTemplate: (id: string) => void;
}) {
  const [templateName, setTemplateName] = useState("");
  const image = appearance.backgroundImageUrl;

  return (
    <aside className="rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      <Section title="Maler">
        <div className="grid grid-cols-2 gap-2">
          {pdfBuilderTemplates.map((template) => (
            <button
              key={template.id}
              type="button"
              title={template.description}
              onClick={() => onApplyTemplate(template)}
              className={secondary}
            >
              {template.name}
            </button>
          ))}
        </div>

        {customTemplates.map((template) => (
          <div key={template.id} className="flex gap-2">
            <button
              type="button"
              onClick={() => onApplyTemplate(template)}
              className={`${secondary} min-w-0 flex-1 truncate text-left`}
            >
              {template.name}
            </button>
            <button
              type="button"
              aria-label={`Slett malen ${template.name}`}
              title="Slett mal"
              onClick={() => onDeleteTemplate(template.id)}
              className={secondary}
            >
              ×
            </button>
          </div>
        ))}

        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!templateName.trim()) return;
            onSaveTemplate(templateName.trim());
            setTemplateName("");
          }}
        >
          <input
            value={templateName}
            onChange={(event) => setTemplateName(event.target.value)}
            placeholder="Navn på egen mal"
            aria-label="Navn på egen mal"
            maxLength={60}
            className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
          />
          <button type="submit" className={secondary}>
            Lagre
          </button>
        </form>
      </Section>

      <Section title="Farger">
        <div className="grid grid-cols-4 gap-2">
          {pdfBuilderPalettes.map((palette) => (
            <button
              key={palette.id}
              type="button"
              title={palette.name}
              aria-label={palette.name}
              aria-pressed={appearance.paletteId === palette.id}
              onClick={() => onAppearance({ paletteId: palette.id })}
              className={`h-10 overflow-hidden rounded-lg border transition ${
                appearance.paletteId === palette.id
                  ? "border-neutral-900 ring-2 ring-neutral-900/20 dark:border-white dark:ring-white/30"
                  : "border-neutral-200 dark:border-neutral-700"
              }`}
              style={{
                background: `linear-gradient(135deg, ${palette.accent} 50%, ${palette.accentSoft} 50%)`,
              }}
            />
          ))}
        </div>
      </Section>

      <Section title="Bilde">
        <div className="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto p-1">
          {presetImages.map((preset) => (
            <button
              key={preset.url}
              type="button"
              title={preset.label}
              aria-label={preset.label}
              aria-pressed={image === preset.url}
              onClick={() =>
                onAppearance({
                  backgroundImageUrl: preset.url,
                  focus: { x: 50, y: 50 },
                })
              }
              className={`aspect-square overflow-hidden rounded-lg border ${
                image === preset.url
                  ? "border-neutral-900 ring-2 ring-neutral-900/20 dark:border-white dark:ring-white/30"
                  : "border-neutral-200 dark:border-neutral-700"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preset.thumbnail ?? preset.url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>

        <UploadButton
          label="Last opp bilde"
          maxSize={1600}
          type="image/jpeg"
          onImage={(backgroundImageUrl) =>
            onAppearance({ backgroundImageUrl, focus: { x: 50, y: 50 } })
          }
        />

        {image && (
          <>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              {appearance.imagePlacement === "background"
                ? "Dra på arket for å velge utsnittet."
                : "Dra bildet på arket for å flytte det. Dra i hjørnet for å endre størrelsen."}
            </p>
            <Segmented
              options={PLACEMENTS}
              value={appearance.photo ? null : appearance.imagePlacement}
              onChange={(imagePlacement) =>
                onAppearance({ imagePlacement, photo: null })
              }
            />
            {appearance.imagePlacement !== "background" && (
              <Segmented
                options={SIZES}
                value={appearance.photo ? null : appearance.imageSize}
                onChange={(imageSize) =>
                  onAppearance({ imageSize, photo: null })
                }
              />
            )}
            <button
              type="button"
              onClick={() =>
                onAppearance({ backgroundImageUrl: null, photo: null })
              }
              className={`${secondary} w-full`}
            >
              Fjern bilde
            </button>
          </>
        )}
      </Section>

      <Section title="Logo">
        <label className="flex items-center gap-2 text-sm text-neutral-900 dark:text-neutral-100">
          <input
            type="checkbox"
            checked={appearance.showLogo}
            onChange={(event) => onAppearance({ showLogo: event.target.checked })}
          />
          Vis «Meløya» eller logo
        </label>
        {appearance.showLogo && (
          <>
            {appearance.logoImageUrl && (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={appearance.logoImageUrl}
                  alt="Valgt logo"
                  className="h-12 w-auto rounded-md border border-neutral-200 bg-white object-contain p-1 dark:border-neutral-700"
                />
                <button
                  type="button"
                  onClick={() => onAppearance({ logoImageUrl: null })}
                  className={secondary}
                >
                  Bruk «Meløya»
                </button>
              </div>
            )}
            <UploadButton
              label="Last opp egen logo"
              maxSize={600}
              type="image/png"
              onImage={(logoImageUrl) => onAppearance({ logoImageUrl })}
            />
          </>
        )}
      </Section>
    </aside>
  );
}
