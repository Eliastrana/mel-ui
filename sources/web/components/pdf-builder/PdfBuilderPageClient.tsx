"use client";

import OpenInApp, { useDevice } from "@/components/pdf-builder/OpenInApp";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  buildDocument,
  fromLegacyDocument,
  normalizeDocument,
  normalizeTemplate,
  pdfBuilderPalettes,
  pdfBuilderTemplates,
  type PdfSetupInput,
  type PdfBuilderAppearance,
  type PdfBuilderDocument,
  type PdfBuilderTemplate,
} from "@/lib/pdfBuilder";
import EditorToolbar from "./EditorToolbar";
import PdfPage, {
  PAGE_HEIGHT,
  PAGE_WIDTH,
  pdfPageStyles,
  type TextWrap,
  wrapVariables,
} from "./PdfPage";
import SetupForm from "./SetupForm";
import SidePanel from "./SidePanel";

const DRAFT_KEY = "pdf-builder.draft.v3";
const TEMPLATES_KEY = "pdf-builder.custom-templates.v3";
const LEGACY_DRAFT_KEY = "pdf-builder.draft.v2";
const LEGACY_TEMPLATES_KEY = "pdf-builder.custom-templates.v2";

const MIN_FONT_SIZE = 8;
const MAX_FONT_SIZE = 36;

function readJson(key: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function loadDraft(): PdfBuilderDocument {
  const current = normalizeDocument(readJson(DRAFT_KEY));
  if (current) return current;

  const legacy = readJson(LEGACY_DRAFT_KEY) as {
    document?: unknown;
    appearance?: unknown;
  } | null;
  return (
    fromLegacyDocument(legacy?.document, legacy?.appearance) ??
    pdfBuilderTemplates[0].document
  );
}

const GAP = 16;
/** More room under a picture than beside it, so a title does not crowd it. */
const BELOW = 44;
/** Narrower than this beside a picture is not worth writing in. */
const MIN_COLUMN = 220;

function wrapAroundPhoto(
  content: HTMLElement,
  area: HTMLElement,
  appearance: PdfBuilderAppearance,
): TextWrap {
  const none: TextWrap = { marginTop: 0, hole: null };
  const { photo, imagePlacement, backgroundImageUrl, showLogo } = appearance;
  content.style.marginTop = "0px";
  if (!photo || !backgroundImageUrl || imagePlacement === "background") {
    return none;
  }

  const top = photo.y - GAP;
  const bottom = photo.y + photo.height + BELOW;

  // The logo cannot flow, so a picture on top of it pushes everything down.
  let marginTop = 0;
  // At the top edge placement the logo sits at the bottom, out of the text.
  const logo =
    showLogo && imagePlacement !== "top"
      ? (content.firstElementChild as HTMLElement)
      : null;
  if (logo) {
    const middle = PAGE_WIDTH / 2;
    const covered =
      photo.x < middle + 100 &&
      photo.x + photo.width > middle - 100 &&
      photo.y < logo.offsetTop + logo.offsetHeight &&
      photo.y + photo.height > logo.offsetTop;
    if (covered) marginTop = Math.max(0, bottom - content.offsetTop);
  }
  content.style.marginTop = `${marginTop}px`;

  const areaTop = area.offsetTop;
  const areaHeight = area.clientHeight;
  const width = area.clientWidth;
  const holeTop = Math.max(0, top - areaTop);
  const holeBottom = Math.min(areaHeight, bottom - areaTop);
  const left = photo.x - GAP - area.offsetLeft;
  const right = photo.x + photo.width + GAP - area.offsetLeft;
  if (holeBottom <= holeTop || right <= 0 || left >= width) {
    return { marginTop, hole: null };
  }

  const before = Math.max(0, left);
  const after = Math.max(0, width - right);
  const hole = { top: holeTop, bottom: holeBottom };
  if (Math.max(before, after) < MIN_COLUMN) {
    return { marginTop, hole: { ...hole, side: "left", width } };
  }
  return {
    marginTop,
    hole:
      after > before
        ? { ...hole, side: "left", width: right }
        : { ...hole, side: "right", width: width - left },
  };
}

function emptyLinesBefore(element: Element) {
  let height = 0;
  let line = element.previousElementSibling;
  while (line?.matches("p, div") && !line.textContent) {
    const style = getComputedStyle(line);
    height += parseFloat(style.lineHeight) + parseFloat(style.marginBottom);
    line = line.previousElementSibling;
  }
  return height;
}

/**
 * Only lines of text flow around a picture; a box would slide in underneath it.
 * A box that reaches the picture is therefore moved below it. The margins are
 * set in a style sheet so they are not saved with the text, and so that the
 * print copy gets them too.
 */
function keepBoxesClear(
  body: HTMLElement,
  sheet: HTMLStyleElement | null,
  hole: TextWrap["hole"],
) {
  if (!sheet) return;
  sheet.textContent = "";
  if (!hole) return;

  let rules = "";
  Array.from(body.children).forEach((child, index) => {
    if (!(child instanceof HTMLElement) || !child.matches("blockquote")) return;
    const top = child.offsetTop - body.offsetTop;
    // Empty lines typed in front of the box are kept as space below the picture.
    const wanted = hole.bottom + emptyLinesBefore(child);
    if (top >= wanted || top + child.offsetHeight <= hole.top) return;

    const previous = child.previousElementSibling;
    const margin = Math.max(
      parseFloat(getComputedStyle(child).marginTop),
      previous ? parseFloat(getComputedStyle(previous).marginBottom) : 0,
    );
    rules += `.pdf-body > :nth-child(${index + 1}) { margin-top: ${margin + wanted - top}px !important; }`;
    // Applied one at a time, since each box moves the ones after it.
    sheet.textContent = rules;
  });
}

/** Marked text is sized from --base, so it follows the automatic size. */
function setSize(element: HTMLElement, size: number) {
  element.style.fontSize = `${size}px`;
  element.style.setProperty("--base", `${size}px`);
}

function loadTemplates(): PdfBuilderTemplate[] {
  const stored = readJson(TEMPLATES_KEY) ?? readJson(LEGACY_TEMPLATES_KEY);
  if (!Array.isArray(stored)) return [];
  return stored
    .map(normalizeTemplate)
    .filter((item): item is PdfBuilderTemplate => item !== null);
}

export default function PdfBuilderPageClient() {
  const { user, loading, signInWithGoogle } = useAuth();
  const device = useDevice();

  if (device === "ios" || device === "android") {
    return <OpenInApp device={device} />;
  }

  if (loading || device === null) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-32 text-sm text-neutral-600 dark:text-neutral-400">
        Laster Plakatbygger …
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-32 text-neutral-900 dark:text-neutral-100">
        <div className="rounded-2xl border border-neutral-200 bg-white p-10 dark:border-neutral-800 dark:bg-neutral-950">
          <h1 className="text-4xl font-semibold">Plakatbygger</h1>
          <p className="mt-4 max-w-2xl text-base leading-8">
            Logg inn for å lage plakater, instruksjoner, infoskriv og programmer
            som PDF.
          </p>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="mt-6 rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white dark:bg-white dark:text-neutral-900"
          >
            Logg inn med Google
          </button>
        </div>
      </main>
    );
  }

  return <Builder />;
}

// Only rendered in the browser after sign-in, so local storage can be read here.
function Builder() {
  const [editing, setEditing] = useState<PdfBuilderDocument | null>(null);
  const [presetImages, setPresetImages] = useState<
    { url: string; label: string; thumbnail?: string }[]
  >([]);
  const [setup, setSetup] = useState<PdfSetupInput>({
    templateId: pdfBuilderTemplates[0].id,
    title: "",
    ingress: "",
    description: "",
    footer: "",
    paletteId: pdfBuilderPalettes[0].id,
    imageUrl: null,
    imagePlacement: "top",
    imageSize: "large",
  });

  useEffect(() => {
    let active = true;
    fetch("/api/pdf-builder/background-images")
      .then((response) => response.json())
      .then((data: { images?: { url: string; label: string; thumbnail?: string }[] }) => {
        if (active && Array.isArray(data.images)) setPresetImages(data.images);
      })
      .catch((error) => {
        console.error("[PdfBuilder] Could not load preset images:", error);
      });
    return () => {
      active = false;
    };
  }, []);

  if (editing) {
    return (
      <Editor
        initialDocument={editing}
        presetImages={presetImages}
        onBack={() => {
          window.scrollTo(0, 0);
          setEditing(null);
        }}
      />
    );
  }

  const hasDraft = Boolean(readJson(DRAFT_KEY) ?? readJson(LEGACY_DRAFT_KEY));

  return (
    <SetupForm
      value={setup}
      onChange={(change) => setSetup((current) => ({ ...current, ...change }))}
      presetImages={presetImages}
      onCreate={() => {
        window.scrollTo(0, 0);
        setEditing(buildDocument(setup, loadDraft().appearance));
      }}
      onContinue={
        hasDraft
          ? () => {
              window.scrollTo(0, 0);
              setEditing(loadDraft());
            }
          : undefined
      }
    />
  );
}

function Editor({
  initialDocument,
  presetImages,
  onBack,
}: {
  initialDocument: PdfBuilderDocument;
  presetImages: { url: string; label: string; thumbnail?: string }[];
  onBack: () => void;
}) {
  const [doc, setDoc] = useState<PdfBuilderDocument>(initialDocument);
  const [revision, setRevision] = useState(0);
  const [templates, setTemplates] =
    useState<PdfBuilderTemplate[]>(loadTemplates);
  const [field, setField] = useState<"body" | "footer">("body");
  const [fontSize, setFontSize] = useState(16);
  const [overflowing, setOverflowing] = useState(false);
  // True when the text already fills the page, so it cannot be made bigger.
  const [atLimit, setAtLimit] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [replaced, setReplaced] = useState<PdfBuilderDocument | null>(null);

  const [wrap, setWrap] = useState<TextWrap>();

  const contentRef = useRef<HTMLDivElement>(null);
  const clearanceRef = useRef<HTMLStyleElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(doc));
    } catch (error) {
      console.warn("[PdfBuilder] Could not save the draft:", error);
    }
  }, [doc]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
    } catch (error) {
      console.warn("[PdfBuilder] Could not save templates:", error);
    }
  }, [templates]);

  // Uses the template's text size, or the largest that still fits on the page.
  const fit = useCallback(() => {
    const area = areaRef.current;
    const body = bodyRef.current;
    const content = contentRef.current;
    if (!area || !body || !content) return;

    const nextWrap = wrapAroundPhoto(content, area, doc.appearance);
    content.style.marginTop = `${nextWrap.marginTop}px`;
    if (nextWrap.hole) body.dataset.wrap = nextWrap.hole.side;
    else delete body.dataset.wrap;
    for (const [name, value] of Object.entries(wrapVariables(nextWrap))) {
      body.style.setProperty(name, value);
    }
    setWrap(nextWrap);

    const fits = (size: number) => {
      setSize(body, size);
      keepBoxesClear(body, clearanceRef.current, nextWrap.hole);
      return (
        body.offsetHeight <= area.clientHeight &&
        body.scrollWidth <= body.clientWidth + 1
      );
    };

    body.style.overflowWrap = "";
    let low = MIN_FONT_SIZE;
    let high = MAX_FONT_SIZE;
    for (let i = 0; i < 9; i += 1) {
      const middle = (low + high) / 2;
      if (fits(middle)) low = middle;
      else high = middle;
    }
    let size = low;

    const tooMuch = !fits(size);
    // A single word wider than the page has to be split after all.
    if (tooMuch) body.style.overflowWrap = "anywhere";
    const preferred = doc.baseSize * doc.textScale;
    setAtLimit(preferred >= size);
    size = Math.max(MIN_FONT_SIZE, Math.min(size, preferred));
    setSize(body, size);
    keepBoxesClear(body, clearanceRef.current, nextWrap.hole);

    setFontSize(size);
    setOverflowing(body.offsetHeight > area.clientHeight);
  }, [doc]);

  useLayoutEffect(() => {
    fit();
  }, [fit, revision]);

  useEffect(() => {
    const fonts = window.document.fonts;
    if (!fonts) return;
    fonts.ready.then(fit).catch(() => {});
    fonts.addEventListener("loadingdone", fit);
    return () => fonts.removeEventListener("loadingdone", fit);
  }, [fit]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => setZoom(Math.min(1, frame.clientWidth / PAGE_WIDTH));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  // The suggested file name in the print dialog is the page title.
  useEffect(() => {
    let previous: string | null = null;
    const before = () => {
      const heading = bodyRef.current?.querySelector("h1, h2, p")?.textContent;
      if (!heading?.trim()) return;
      previous = window.document.title;
      window.document.title = heading.trim().slice(0, 80);
    };
    const after = () => {
      if (previous !== null) window.document.title = previous;
      previous = null;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);

  const update = (change: Partial<PdfBuilderDocument>) => {
    setDoc((current) => ({ ...current, ...change }));
  };

  const updateAppearance = (change: Partial<PdfBuilderAppearance>) => {
    setDoc((current) => ({
      ...current,
      appearance: { ...current.appearance, ...change },
    }));
  };

  const show = (next: PdfBuilderDocument) => {
    setDoc(next);
    setRevision((value) => value + 1);
  };

  return (
    <main className="mx-auto min-h-screen max-w-[1200px] px-3 pb-32 pt-28 text-neutral-900 dark:text-neutral-100 sm:px-6 sm:pt-32">
      <style
        dangerouslySetInnerHTML={{
          __html: `${pdfPageStyles}
            @page { size: A4 portrait; margin: 0; }
            #pdf-print-root { display: none; }
            @media print {
              html, body {
                margin: 0 !important; padding: 0 !important; background: white !important;
                width: 210mm !important; height: 297mm !important;
                min-height: 0 !important; overflow: hidden !important;
              }
              body > :not(#pdf-print-root) { display: none !important; }
              #pdf-print-root { display: block !important; }
            }`,
        }}
      />

      <style ref={clearanceRef} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Plakatbygger</h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Klikk på arket og skriv. Marker tekst for å endre den.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onBack}
            className="rounded-full border border-neutral-300 px-5 py-3 text-sm font-medium dark:border-neutral-700"
          >
            Tilbake til start
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            Last ned PDF
          </button>
        </div>
      </div>

      {replaced && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm dark:border-neutral-800 dark:bg-neutral-950"
        >
          <span>Malen er satt inn.</span>
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => {
              show(replaced);
              setReplaced(null);
            }}
          >
            Få tilbake teksten
          </button>
        </div>
      )}

      {overflowing && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900"
        >
          Det er mer tekst enn det er plass til på siden. Fjern litt tekst,
          eller gjør bildet mindre.
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div ref={frameRef} className="min-w-0">
          <div
            className="mx-auto overflow-hidden border border-neutral-200 dark:border-neutral-800"
            style={{ width: PAGE_WIDTH * zoom, height: PAGE_HEIGHT * zoom }}
          >
            <div
              style={{
                width: PAGE_WIDTH,
                transform: `scale(${zoom})`,
                transformOrigin: "top left",
              }}
            >
              <PdfPage
                html={doc.html}
                footerHtml={doc.footerHtml}
                appearance={doc.appearance}
                editing={{
                  contentRef,
                  onAppearance: updateAppearance,
                  areaRef,
                  bodyRef,
                  footerRef,
                  revision,
                  onBodyInput: (html) => {
                    setReplaced(null);
                    update({ html });
                  },
                  onFooterInput: (footerHtml) => update({ footerHtml }),
                  onFocus: setField,
                }}
              />
            </div>
          </div>
        </div>

        <SidePanel
          appearance={doc.appearance}
          onAppearance={updateAppearance}
          presetImages={presetImages}
          customTemplates={templates}
          onApplyTemplate={(template) => {
            setReplaced(doc);
            // The built-in templates keep the colours, picture and logo already chosen.
            show(
              template.isCustom
                ? template.document
                : { ...template.document, appearance: doc.appearance },
            );
          }}
          onSaveTemplate={(name) =>
            setTemplates((current) => [
              {
                id: `custom-${Date.now()}`,
                name,
                description: "",
                document: doc,
                isCustom: true,
              },
              ...current.filter((item) => item.name !== name),
            ])
          }
          onDeleteTemplate={(id) =>
            setTemplates((current) => current.filter((item) => item.id !== id))
          }
        />
      </div>

      {/* The dock stays at the bottom. The right margin leaves room for the chat button. */}
      <div className="pointer-events-none fixed bottom-3 left-3 right-24 z-40 flex justify-center xl:right-3">
        <div className="pointer-events-auto min-w-0 max-w-full">
          <EditorToolbar
            field={field}
            textScale={doc.textScale}
            atLimit={atLimit}
            onTextScale={(textScale) => update({ textScale })}
          />
        </div>
      </div>

      {createPortal(
        <div id="pdf-print-root">
          <PdfPage
            html={doc.html}
            footerHtml={doc.footerHtml}
            appearance={doc.appearance}
            fontSize={fontSize}
            wrap={wrap}
          />
        </div>,
        window.document.body,
      )}
    </main>
  );
}
