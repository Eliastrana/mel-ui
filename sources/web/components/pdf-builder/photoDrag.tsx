"use client";

import type { PdfBuilderAppearance } from "@/lib/pdfBuilder";

type Change = (change: Partial<PdfBuilderAppearance>) => void;

const MIN_SIZE = 80;
/** How much of the picture must stay on the page. */
const KEEP = 60;
const SNAP = 8;

/** Follows the pointer until it is released, in page pixels. */
function track(
  event: React.PointerEvent<HTMLElement>,
  onMove: (dx: number, dy: number) => void,
) {
  if (event.button !== 0) return;
  const page = event.currentTarget.closest<HTMLElement>(".pdf-page");
  if (!page) return;
  // The page is shown scaled down on small screens.
  const scale = page.getBoundingClientRect().width / page.offsetWidth || 1;
  const startX = event.clientX;
  const startY = event.clientY;
  let moving = false;

  const move = (next: PointerEvent) => {
    const dx = (next.clientX - startX) / scale;
    const dy = (next.clientY - startY) / scale;
    // A plain click should not nudge anything.
    if (!moving && Math.hypot(dx, dy) < 4) return;
    moving = true;
    next.preventDefault();
    onMove(dx, dy);
  };
  const noSelect = (next: Event) => next.preventDefault();
  const stop = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
    window.document.removeEventListener("selectstart", noSelect);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", stop);
  window.addEventListener("pointercancel", stop);
  window.document.addEventListener("selectstart", noSelect);
}

/** Where the picture is now, also when it has not been moved before. */
function currentRect(frame: HTMLElement, page: HTMLElement) {
  const pageBox = page.getBoundingClientRect();
  const scale = pageBox.width / page.offsetWidth || 1;
  const box = frame.getBoundingClientRect();
  const rect = {
    x: (box.left - pageBox.left) / scale,
    y: (box.top - pageBox.top) / scale,
    width: box.width / scale,
    height: box.height / scale,
  };

  // A picture shown in full leaves empty space around it; use the picture itself.
  const image = frame.querySelector<HTMLImageElement>("img[data-contain]");
  if (image?.naturalWidth && image.naturalHeight) {
    const ratio = image.naturalWidth / image.naturalHeight;
    const width = Math.min(rect.width, rect.height * ratio);
    const height = width / ratio;
    rect.x += (rect.width - width) / 2;
    rect.y += (rect.height - height) / 2;
    rect.width = width;
    rect.height = height;
  }
  return rect;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Snaps to the edges and the middle of the page. */
function snap(value: number, targets: number[]) {
  return targets.find((target) => Math.abs(target - value) < SNAP) ?? value;
}

export function dragPhoto(
  event: React.PointerEvent<HTMLElement>,
  mode: "move" | "resize",
  onChange: Change,
) {
  event.stopPropagation();
  const frame =
    mode === "move" ? event.currentTarget : event.currentTarget.parentElement;
  const page = frame?.closest<HTMLElement>(".pdf-page");
  if (!frame || !page) return;
  const start = currentRect(frame, page);
  const pageWidth = page.offsetWidth;
  const pageHeight = page.offsetHeight;

  track(event, (dx, dy) => {
    const rect = { ...start };
    if (mode === "move") {
      rect.x = snap(clamp(start.x + dx, KEEP - start.width, pageWidth - KEEP), [
        0,
        (pageWidth - start.width) / 2,
        pageWidth - start.width,
      ]);
      rect.y = snap(
        clamp(start.y + dy, KEEP - start.height, pageHeight - KEEP),
        [0, pageHeight - start.height],
      );
    } else {
      rect.width = snap(clamp(start.width + dx, MIN_SIZE, pageWidth * 1.5), [
        pageWidth - start.x,
      ]);
      rect.height = clamp(start.height + dy, MIN_SIZE, pageHeight * 1.5);
    }
    onChange({ photo: rect });
  });
}

/** A background fills the page, so dragging chooses which part of it shows. */
export function dragBackground(
  event: React.PointerEvent<HTMLElement>,
  focus: PdfBuilderAppearance["focus"],
  onChange: Change,
) {
  if ((event.target as HTMLElement).closest("[contenteditable]")) return;
  const image = event.currentTarget.querySelector<HTMLImageElement>(
    "img[data-background]",
  );
  if (!image?.naturalWidth) return;

  const scale = Math.max(
    image.offsetWidth / image.naturalWidth,
    image.offsetHeight / image.naturalHeight,
  );
  const spareX = image.naturalWidth * scale - image.offsetWidth;
  const spareY = image.naturalHeight * scale - image.offsetHeight;

  track(event, (dx, dy) => {
    onChange({
      focus: {
        x: spareX > 1 ? clamp(focus.x - (dx / spareX) * 100, 0, 100) : focus.x,
        y: spareY > 1 ? clamp(focus.y - (dy / spareY) * 100, 0, 100) : focus.y,
      },
    });
  });
}

export function ResizeHandle({ onAppearance }: { onAppearance: Change }) {
  return (
    <span
      role="presentation"
      title="Dra for å endre størrelsen"
      onPointerDown={(event) => dragPhoto(event, "resize", onAppearance)}
      className="absolute bottom-2 right-2 h-6 w-6 cursor-nwse-resize touch-none rounded-full border-2 border-white bg-[var(--pdf-accent)]"
    />
  );
}
