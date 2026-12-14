"use client";

import {
  memo,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type RefObject,
} from "react";
import {
  getPalette,
  type PdfBuilderAppearance,
  type PdfImageSize,
} from "@/lib/pdfBuilder";
import { dragBackground, dragPhoto, ResizeHandle } from "./photoDrag";

/** A4 at 96 dpi. The page is always laid out at this size and scaled to fit. */
export const PAGE_WIDTH = 794;
export const PAGE_HEIGHT = 1122;

const BANNER_HEIGHT: Record<PdfImageSize, number> = {
  small: 220,
  medium: 320,
  large: 430,
};

const PICTURE_HEIGHT: Record<PdfImageSize, number> = {
  small: 200,
  medium: 320,
  large: 450,
};

function isEmptyLine(element: Element | null): element is HTMLElement {
  return (
    !!element && !element.textContent && !element.matches("ul, ol, blockquote")
  );
}

function placeCaret(element: Element) {
  const selection = window.getSelection();
  selection?.removeAllRanges();
  const range = window.document.createRange();
  range.setStart(element, 0);
  selection?.addRange(range);
}

/**
 * Backspace next to empty lines removes the lines themselves. Left to the
 * browser, an empty first line cannot be deleted, and joining lines loses the
 * size chosen for the text below.
 */
function removeEmptyLines(editor: HTMLElement): boolean {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return false;
  const range = selection.getRangeAt(0);
  const lines = Array.from(editor.children);

  if (!range.collapsed) {
    // Only empty lines are marked.
    if (range.toString().trim()) return false;
    const marked = lines.filter(
      (line) => isEmptyLine(line) && range.intersectsNode(line),
    );
    const next = marked.at(-1)?.nextElementSibling;
    if (!next) return false;
    marked.forEach((line) => line.remove());
    placeCaret(next);
    return true;
  }

  const line = lines.find((child) => child.contains(range.startContainer));
  if (!line) return false;
  if (isEmptyLine(line) && !line.previousElementSibling) {
    const next = line.nextElementSibling;
    if (!next) return false;
    line.remove();
    placeCaret(next);
    return true;
  }

  const before = range.cloneRange();
  before.setStart(line, 0);
  const previous = line.previousElementSibling;
  if (before.toString() || !isEmptyLine(previous)) return false;
  previous.remove();
  return true;
}

/** How the text avoids a picture placed by hand. */
export type TextWrap = {
  marginTop: number;
  /** Space the lines leave free; the text runs on the other side of it. */
  hole: {
    side: "left" | "right";
    width: number;
    top: number;
    bottom: number;
  } | null;
};

export function wrapVariables(wrap?: TextWrap): Record<string, string> {
  if (!wrap?.hole) return {};
  return {
    "--wrap-width": `${wrap.hole.width}px`,
    "--wrap-top": `${wrap.hole.top}px`,
    "--wrap-bottom": `${wrap.hole.bottom}px`,
  };
}

/**
 * Enter at the start of a box adds an empty line in front of it, so the box can
 * be moved down. The browser would add a second empty box instead.
 */
function addLineBeforeBox(editor: HTMLElement): boolean {
  const selection = window.getSelection();
  if (!selection?.rangeCount || !selection.isCollapsed) return false;
  const range = selection.getRangeAt(0);
  const box = Array.from(editor.children).find(
    (child) =>
      child.matches("blockquote") && child.contains(range.startContainer),
  );
  if (!box?.textContent) return false;
  const before = range.cloneRange();
  before.setStart(box, 0);
  if (before.toString()) return false;

  const line = window.document.createElement("p");
  line.append(window.document.createElement("br"));
  box.before(line);
  return true;
}

type EditableProps = {
  elementRef: RefObject<HTMLDivElement | null>;
  initialHtml: string;
  /** The text is only written to the page again when this changes. */
  revision: number;
  onInput: (html: string) => void;
  onFocus: () => void;
  className: string;
  placeholder: string;
  label: string;
};

/**
 * React must not re-render what the user is typing, or the cursor jumps and
 * undo stops working. So the HTML is set by hand.
 */
const Editable = memo(
  function Editable({
    elementRef,
    initialHtml,
    revision,
    onInput,
    onFocus,
    className,
    placeholder,
    label,
  }: EditableProps) {
    const htmlRef = useRef(initialHtml);
    useLayoutEffect(() => {
      htmlRef.current = initialHtml;
    }, [initialHtml]);

    useLayoutEffect(() => {
      if (elementRef.current) elementRef.current.innerHTML = htmlRef.current;
    }, [elementRef, revision]);

    const report = () => {
      const element = elementRef.current;
      if (!element) return;
      // Browsers leave a stray <br> behind when everything is deleted.
      const isEmpty =
        !element.textContent?.trim() && !element.querySelector("li");
      element.dataset.empty = String(isEmpty);
      onInput(isEmpty ? "" : element.innerHTML);
    };

    useLayoutEffect(() => {
      const element = elementRef.current;
      if (element) element.dataset.empty = String(!element.textContent?.trim());
    }, [elementRef, revision]);

    return (
      <div
        ref={elementRef}
        className={className}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        data-placeholder={placeholder}
        spellCheck
        lang="nb"
        onInput={report}
        onFocus={() => {
          window.document.execCommand("defaultParagraphSeparator", false, "p");
          onFocus();
        }}
        onPaste={(event) => {
          event.preventDefault();
          const text = event.clipboardData.getData("text/plain");
          window.document.execCommand("insertText", false, text);
        }}
        onDrop={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (
            event.key === "Backspace" &&
            removeEmptyLines(event.currentTarget)
          ) {
            event.preventDefault();
            report();
            return;
          }
          if (event.key !== "Enter" || event.shiftKey) return;
          if (addLineBeforeBox(event.currentTarget)) {
            event.preventDefault();
            report();
            return;
          }
          // Enter on an empty line leaves a highlighted box.
          const node = window.getSelection()?.anchorNode;
          const start = node instanceof Element ? node : node?.parentElement;
          const block = start?.closest("p, div, blockquote");
          if (!block?.closest("blockquote") || block.textContent?.trim())
            return;
          event.preventDefault();
          window.document.execCommand("formatBlock", false, "p");
        }}
      />
    );
  },
  (previous, next) => previous.revision === next.revision,
);

export type PageEditing = {
  contentRef: RefObject<HTMLDivElement | null>;
  onAppearance: (change: Partial<PdfBuilderAppearance>) => void;
  areaRef: RefObject<HTMLDivElement | null>;
  bodyRef: RefObject<HTMLDivElement | null>;
  footerRef: RefObject<HTMLDivElement | null>;
  revision: number;
  onBodyInput: (html: string) => void;
  onFooterInput: (html: string) => void;
  onFocus: (field: "body" | "footer") => void;
};

export default function PdfPage({
  html,
  footerHtml,
  appearance,
  fontSize,
  wrap,
  editing,
}: {
  html: string;
  footerHtml: string;
  appearance: PdfBuilderAppearance;
  fontSize?: number;
  /** Only used by the print copy; the editor applies it directly. */
  wrap?: TextWrap;
  /** Leave out to render the static copy used for printing. */
  editing?: PageEditing;
}) {
  const palette = getPalette(appearance.paletteId);
  const image = appearance.backgroundImageUrl;
  const placement = appearance.imagePlacement;
  const background = Boolean(image) && placement === "background";
  const photo = background ? null : appearance.photo;
  const position = `${appearance.focus.x}% ${appearance.focus.y}%`;
  const draggable = editing
    ? {
        title: "Dra for å flytte bildet",
        onPointerDown: (event: React.PointerEvent<HTMLElement>) =>
          dragPhoto(event, "move", editing.onAppearance),
      }
    : {};
  const movable = editing
    ? "pointer-events-auto cursor-move touch-none select-none outline-dashed outline-2 outline-transparent hover:outline-[var(--pdf-accent)]"
    : "";
  const handle = editing && (
    <ResizeHandle onAppearance={editing.onAppearance} />
  );
  // With the picture along the top edge, the logo signs off the page instead.
  const logoAtBottom = Boolean(image) && placement === "top";
  const logo = appearance.logoImageUrl;
  const wordmark = appearance.showLogo && (
    <div
      className={`relative z-20 flex shrink-0 justify-center ${logoAtBottom ? "mt-3" : "mb-4"}`}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="h-16 w-auto object-contain" />
      ) : (
        <span className="pdf-wordmark">Meløya</span>
      )}
    </div>
  );

  const style = {
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
    backgroundColor: palette.panelBackground,
    color: palette.text,
    "--pdf-accent": palette.accent,
    "--pdf-soft": palette.accentSoft,
    "--pdf-muted": palette.muted,
  } as CSSProperties;

  return (
    <div
      className={`pdf-page relative overflow-hidden ${background && editing ? "cursor-move" : ""}`}
      style={style}
      onPointerDown={
        editing && background
          ? (event) =>
              dragBackground(event, appearance.focus, editing.onAppearance)
          : undefined
      }
    >
      {background && image && (
        <div className="pointer-events-none absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt=""
            data-background
            className="h-full w-full object-cover"
            style={{ objectPosition: position }}
          />
          <div
            className="absolute inset-0"
            style={{ backgroundColor: `${palette.panelBackground}d9` }}
          />
        </div>
      )}

      {image && !photo && placement === "top" && (
        <div
          {...draggable}
          className={`absolute inset-x-0 top-0 ${movable}`}
          style={{ height: BANNER_HEIGHT[appearance.imageSize] }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt=""
            draggable={false}
            className="h-full w-full object-cover"
          />
          {handle}
        </div>
      )}

      <div className="pointer-events-none relative flex h-full flex-col px-14 pb-10 pt-12">
        {image && !photo && placement === "top" && (
          <div
            className="shrink-0"
            style={{ height: BANNER_HEIGHT[appearance.imageSize] + 8 }}
          />
        )}

        <div
          ref={editing?.contentRef}
          className="pointer-events-auto flex min-h-0 flex-1 flex-col"
          style={editing ? undefined : { marginTop: wrap?.marginTop }}
        >
          {!logoAtBottom && wordmark}

          <div
            ref={editing?.areaRef}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
            onMouseDown={(event) => {
              // A click on empty paper starts writing at the end of the text.
              const body = editing?.bodyRef.current;
              if (!body || event.target !== event.currentTarget) return;
              event.preventDefault();
              body.focus();
              const selection = window.getSelection();
              selection?.selectAllChildren(body.lastElementChild ?? body);
              selection?.collapseToEnd();
            }}
          >
            {editing ? (
              <Editable
                elementRef={editing.bodyRef}
                initialHtml={html}
                revision={editing.revision}
                onInput={editing.onBodyInput}
                onFocus={() => editing.onFocus("body")}
                className="pdf-doc pdf-body shrink-0"
                placeholder="Skriv her …"
                label="Tekst på siden"
              />
            ) : (
              <div
                className="pdf-doc pdf-body shrink-0"
                data-wrap={wrap?.hole?.side}
                style={
                  {
                    fontSize,
                    "--base": `${fontSize}px`,
                    ...wrapVariables(wrap),
                  } as CSSProperties
                }
                dangerouslySetInnerHTML={{ __html: html }}
              />
            )}
          </div>
        </div>

        {image && !photo && placement === "centered" && (
          <div
            {...draggable}
            className={`relative mt-5 shrink-0 ${movable}`}
            style={{ height: PICTURE_HEIGHT[appearance.imageSize] }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image}
              alt=""
              draggable={false}
              data-contain
              className="h-full w-full object-contain"
            />
            {handle}
          </div>
        )}

        <div className="pointer-events-auto relative z-20 mt-5 shrink-0">
          {editing ? (
            <Editable
              elementRef={editing.footerRef}
              initialHtml={footerHtml}
              revision={editing.revision}
              onInput={editing.onFooterInput}
              onFocus={() => editing.onFocus("footer")}
              className="pdf-doc pdf-footer"
              placeholder="Bunntekst, f.eks. kontaktinfo"
              label="Bunntekst"
            />
          ) : (
            <div
              className="pdf-doc pdf-footer"
              dangerouslySetInnerHTML={{ __html: footerHtml }}
            />
          )}
        </div>

        {logoAtBottom && wordmark}
      </div>

      {image && photo && (
        <div
          {...draggable}
          className={`absolute z-10 ${movable}`}
          style={{
            left: photo.x,
            top: photo.y,
            width: photo.width,
            height: photo.height,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt=""
            draggable={false}
            className="h-full w-full object-cover"
          />
          {handle}
        </div>
      )}
    </div>
  );
}

export const pdfPageStyles = `
  .pdf-page { -webkit-print-color-adjust: exact; print-color-adjust: exact; text-align: left; }
  .pdf-page * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pdf-wordmark { font-family: "Redaction", Georgia, serif; font-weight: 700; font-size: 44px; line-height: 1.1; color: var(--pdf-accent); }
  .pdf-doc { --block: var(--base, 16px); }
  .pdf-doc h1 { --block: calc(var(--base, 16px) * 2.3); }
  .pdf-doc h2 { --block: calc(var(--base, 16px) * 1.35); }
  .pdf-doc h3 { --block: calc(var(--base, 16px) * 1.15); }
  /* Sizes chosen for marked text, relative to the line they are in so they do not stack. */
  .pdf-doc font[size="1"] { font-size: calc(var(--block) * 0.6); }
  .pdf-doc font[size="2"] { font-size: calc(var(--block) * 0.8); }
  .pdf-doc font[size="3"] { font-size: var(--block); }
  .pdf-doc font[size="4"] { font-size: calc(var(--block) * 1.25); }
  .pdf-doc font[size="5"] { font-size: calc(var(--block) * 1.55); }
  .pdf-doc font[size="6"] { font-size: calc(var(--block) * 1.9); }
  .pdf-doc font[size="7"] { font-size: calc(var(--block) * 2.4); }
  /* An invisible float shaped like the picture, so lines run above, below and beside it. */
  .pdf-doc[data-wrap]:not([data-empty="true"])::before {
    content: ""; float: left; width: var(--wrap-width); height: var(--wrap-bottom);
    shape-outside: inset(var(--wrap-top) 0 0 0);
  }
  .pdf-doc[data-wrap="right"]:not([data-empty="true"])::before { float: right; }
  .pdf-doc { display: flow-root; line-height: 1.45; outline: none; color: inherit; overflow-wrap: normal; }
  .pdf-doc[data-empty="true"] { position: relative; min-height: 1.45em; }
  .pdf-doc[data-empty="true"]::before {
    content: attr(data-placeholder); position: absolute; inset: 0; opacity: 0.4; pointer-events: none;
  }
  /* The site colours lists and paragraphs for dark mode; the paper stays light. */
  .pdf-doc :not(font) { color: inherit; }
  .pdf-doc p, .pdf-doc div { margin: 0 0 0.6em; }
  .pdf-doc h1, .pdf-doc h2, .pdf-doc h3 { letter-spacing: normal; }
  .pdf-doc h1 { font-size: 2.3em; font-weight: 700; line-height: 1.1; margin: 0 0 0.3em; }
  .pdf-doc h2 { font-size: 1.35em; font-weight: 700; line-height: 1.25; margin: 0.8em 0 0.3em; }
  .pdf-doc h3 { font-size: 1.15em; font-weight: 400; line-height: 1.35; margin: 0 0 0.8em; color: var(--pdf-muted); }
  .pdf-doc > :first-child { margin-top: 0; }
  .pdf-doc > :last-child { margin-bottom: 0; }
  .pdf-doc ul, .pdf-doc ol { margin: 0 0 0.7em; padding-left: 1.4em; }
  .pdf-doc ul { list-style: disc; }
  .pdf-doc ol { list-style: decimal; }
  .pdf-doc li { margin: 0 0 0.2em; }
  .pdf-doc li[style*="center"], .pdf-doc [style*="center"] li { list-style-position: inside; }
  .pdf-doc li::marker { color: var(--pdf-accent); }
  /* Chrome places outside markers by the float's box, not its shape, which
     throws them across the page. Inside markers follow the text. */
  .pdf-doc[data-wrap] ul, .pdf-doc[data-wrap] ol { padding-left: 0.4em; }
  .pdf-doc[data-wrap] li { list-style-position: inside; }
  .pdf-doc blockquote {
    margin: 0.6em 0; padding: 0.6em 0.9em; border-left: 4px solid var(--pdf-accent);
    background: var(--pdf-soft); font-style: normal;
  }
  /* Chrome adds these when lines are merged; they would break the automatic sizing. */
  .pdf-doc span[style] { font-family: inherit !important; font-size: inherit !important; line-height: inherit !important; }
  .pdf-doc b, .pdf-doc strong { font-weight: 700; }
  .pdf-doc.pdf-footer { --base: 13px; --block: 13px; font-size: 13px; color: var(--pdf-muted); max-height: 76px; overflow: hidden; }
  .pdf-doc.pdf-footer[data-empty="true"]:not(:hover):not(:focus)::before { opacity: 0; }
  .pdf-doc.pdf-footer p, .pdf-doc.pdf-footer div { margin: 0; }
`;
