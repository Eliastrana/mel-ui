"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { animate, motion, useDragControls, useMotionValue, type PanInfo } from "framer-motion";

const DESKTOP_QUERY = "(min-width: 768px)";
const PEEK = 118; // px of the sheet that stay visible when it is put away
const FULL_SHARE = 0.92; // how tall the sheet is at its highest, of the page height
const HALF_SHARE = 0.45;
type Detent = "peek" | "half" | "full";

function useDesktop() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(DESKTOP_QUERY);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false,
  );
}

/**
 * Departures over a full-screen map. On a wide screen it is a card on the left; on a phone it is a bottom sheet like
 * the one in iOS Maps: a grabber on top, three heights (just the lip, half, nearly full), dragged by the handle and
 * snapped by how far and how fast it was let go. The content scrolls only when the sheet is fully up.
 */
export default function MapSheet({ title, children }: { title: string; children: ReactNode }) {
  const desktop = useDesktop();
  return desktop ? <SideCard title={title}>{children}</SideCard> : <BottomSheet title={title}>{children}</BottomSheet>;
}

function SideCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="absolute bottom-4 left-4 top-24 z-10 flex w-[400px] max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
      <h2 className="px-5 pb-3 pt-5 text-3xl">{title}</h2>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </aside>
  );
}

function BottomSheet({ title, children }: { title: string; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [pageHeight, setPageHeight] = useState(0);
  const [detent, setDetent] = useState<Detent>("half");
  const y = useMotionValue(0);
  const controls = useDragControls();

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setPageHeight(el.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const height = Math.round(pageHeight * FULL_SHARE);
  // How far down the sheet sits at each height: 0 is fully up.
  const offsets: Record<Detent, number> = {
    full: 0,
    half: Math.max(0, height - Math.round(pageHeight * HALF_SHARE)),
    peek: Math.max(0, height - PEEK),
  };

  useEffect(() => {
    if (!pageHeight) return;
    animate(y, offsets[detent], { type: "spring", stiffness: 420, damping: 42 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detent, pageHeight]);

  useEffect(() => {
    if (detent !== "full" && body.current) body.current.scrollTop = 0;
  }, [detent]);

  const settle = (_: unknown, info: PanInfo) => {
    const projected = y.get() + info.velocity.y * 0.2;
    const order: Detent[] = ["full", "half", "peek"];
    const next = order.reduce((best, d) => (Math.abs(offsets[d] - projected) < Math.abs(offsets[best] - projected) ? d : best), "half" as Detent);
    if (next === detent) animate(y, offsets[next], { type: "spring", stiffness: 420, damping: 42 });
    setDetent(next);
  };

  const full = detent === "full";

  return (
    <div ref={frame} className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {pageHeight > 0 && (
        <motion.section
          aria-label={title}
          className="pointer-events-auto absolute inset-x-0 bottom-0 flex flex-col rounded-t-[28px] border-t border-neutral-200 bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.15)] dark:border-neutral-800 dark:bg-neutral-900"
          style={{ height, y }}
          drag="y"
          dragListener={false}
          dragControls={controls}
          dragConstraints={{ top: 0, bottom: offsets.peek }}
          dragElastic={{ top: 0.05, bottom: 0.1 }}
          dragMomentum={false}
          onDragEnd={settle}
        >
          {/* The grabber and title are the handle: dragging them moves the sheet, tapping the lip raises it. */}
          <div
            className="cursor-grab touch-none select-none px-5 pb-2 pt-3 active:cursor-grabbing"
            onPointerDown={(event) => controls.start(event)}
            onClick={() => detent === "peek" && setDetent("half")}
          >
            <div className="mx-auto mb-3 h-[5px] w-9 rounded-full bg-neutral-900/25 dark:bg-white/30" />
            <h2 className="text-2xl">{title}</h2>
          </div>
          {/* Below full height the body belongs to the drag; fully up it scrolls on its own. */}
          <div
            ref={body}
            className={`min-h-0 flex-1 ${full ? "overflow-y-auto overscroll-contain" : "touch-none overflow-hidden"}`}
            onPointerDown={(event) => {
              if (!full) controls.start(event);
            }}
          >
            {children}
          </div>
        </motion.section>
      )}
    </div>
  );
}
