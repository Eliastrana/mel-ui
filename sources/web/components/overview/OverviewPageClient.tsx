"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useMotionValue, type PanInfo } from "framer-motion";
import { useAuth } from "@/components/auth/AuthProvider";
import NewsArticleContent from "@/components/news/NewsArticleContent";
import EventOccurrenceContent from "@/components/calendar/EventOccurrenceContent";
import { markNewsSeen } from "@/lib/newsViews";
import { markEventSeen } from "@/lib/eventViews";
import {
  subscribeMySeenEvents,
  subscribeMySeenNews,
  type MySeenEvent,
  type MySeenNews,
} from "@/lib/userActivity";
import type { Nyhet } from "@/types/sanity";
import Button from "@/design-system/ui/Button";

type NewsSlide = {
  kind: "news";
  _id: string;
  item: Nyhet;
};

type EventSlide = {
  kind: "event";
  _id: string;
  occurrenceId: string;
  eventId: string;
  date: string;
  item: {
    title: string;
    description?: string;
    location?: string;
    imageUrl?: string;
    occurrenceDate: string;
    endTime?: string;
  };
};

type OverviewSlide = NewsSlide | EventSlide;

type FetchState = {
  items: OverviewSlide[];
  fetchedAt: number | null;
};

const MAX_DOTS = 8;
const SWIPE_THRESHOLD = 50;
const SWIPE_VELOCITY = 300;

function ProgressDots({
                        total,
                        active,
                        items,
                        onGoTo,
                      }: {
  total: number;
  active: number;
  items: OverviewSlide[];
  onGoTo: (index: number) => void;
}) {
  const dotBase = "h-2.5 rounded-full transition-all duration-200";
  const dotActive = "w-8 bg-neutral-800 dark:bg-white";
  const dotInactive =
      "w-2.5 bg-neutral-800/30 hover:bg-neutral-800/50 dark:bg-white/40 dark:hover:bg-white/60";

  if (total <= MAX_DOTS) {
    return (
        <>
          {Array.from({ length: total }, (_, i) => {
            const isActive = i === active;
            const key = i === total - 1 ? "completion-slide" : items[i]?._id ?? i;
            return (
                <button
                    key={key}
                    type="button"
                    onClick={() => onGoTo(i)}
                    aria-label={`Gå til punkt ${i + 1}`}
                    className={[dotBase, isActive ? dotActive : dotInactive].join(" ")}
                />
            );
          })}
        </>
    );
  }

  let windowStart = active - Math.floor(MAX_DOTS / 2);
  windowStart = Math.max(0, Math.min(total - MAX_DOTS, windowStart));

  return (
      <>
        {Array.from({ length: MAX_DOTS }, (_, slot) => {
          const i = windowStart + slot;
          const isActive = i === active;
          const isLast = slot === MAX_DOTS - 1;
          const remaining = total - 1 - i;
          const showOverflow = isLast && remaining > 0;

          if (showOverflow) {
            return (
                <button
                    key="overflow"
                    type="button"
                    onClick={() => onGoTo(Math.min(i + 1, total - 1))}
                    aria-label={`${remaining} flere`}
                    className="flex h-5 min-w-[2rem] items-center justify-center rounded-full bg-neutral-800/30 px-1.5 text-[11px] font-medium text-neutral-700 transition-all hover:bg-neutral-800/50 dark:bg-white/40 dark:text-white/90 dark:hover:bg-white/60"
                >
                  +{remaining}
                </button>
            );
          }

          return (
              <button
                  key={i}
                  type="button"
                  onClick={() => onGoTo(i)}
                  aria-label={`Gå til punkt ${i + 1}`}
                  className={[dotBase, isActive ? dotActive : dotInactive].join(" ")}
              />
          );
        })}
      </>
  );
}

function SlideContent({ slide }: { slide: OverviewSlide | "completion" | null }) {
  if (!slide) return null;

  if (slide === "completion") {
    return (
        <div className="flex min-h-[calc(85vh-6rem)] items-center justify-center px-8 py-16 text-center">
          <div>
            <h3 className="mt-4 text-3xl font-semibold">Du har sett alt</h3>
            <p className="mb-10 mt-3 text-base text-gray-600 dark:text-gray-300">
              Ingen flere nyheter eller arrangementer akkurat nå.
            </p>
            <Button variant="primary" href="/">
              Tilbake til forsiden
            </Button>
          </div>
        </div>
    );
  }

  if (slide.kind === "news") {
    return (
        <NewsArticleContent
            nyhet={slide.item}
            className="container mx-auto px-0 py-4"
            trackView={false}
        />
    );
  }

  return (
      <EventOccurrenceContent
          eventId={slide.eventId}
          date={slide.date}
          occurrence={slide.item}
          className="mx-auto max-w-3xl px-0 py-4"
          trackView={false}
      />
  );
}

function ArrowButton({
                       direction,
                       onClick,
                       disabled,
                     }: {
  direction: "left" | "right";
  onClick: () => void;
  disabled: boolean;
}) {
  return (
      <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={direction === "left" ? "Forrige" : "Neste"}
          className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-600 transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-white/5"
      >
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
          {direction === "left" ? (
              <polyline points="15 18 9 12 15 6" />
          ) : (
              <polyline points="9 18 15 12 9 6" />
          )}
        </svg>
      </button>
  );
}

export default function OverviewPageClient() {
  const { user, loading: authLoading, signInWithGoogle } = useAuth();
  const [seenNews, setSeenNews] = useState<MySeenNews[]>([]);
  const [seenEvents, setSeenEvents] = useState<MySeenEvent[]>([]);
  const [feedLoading, setFeedLoading] = useState<boolean | null>(null);
  const [items, setItems] = useState<OverviewSlide[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [seenReady, setSeenReady] = useState(false);

  const hasFetchedRef = useRef(false);
  const markedIdsRef = useRef<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(activeIndex);
  const isAnimatingRef = useRef(false);
  const x = useMotionValue(0);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    if (!user) {
      setSeenReady(false);
      return;
    }

    let newsSettled = false;
    let eventsSettled = false;

    const maybeReady = () => {
      if (newsSettled && eventsSettled) setSeenReady(true);
    };

    const unsubNews = subscribeMySeenNews(user.uid, (data) => {
      setSeenNews(data);
      if (!newsSettled) {
        newsSettled = true;
        maybeReady();
      }
    });

    const unsubEvents = subscribeMySeenEvents(user.uid, (data) => {
      setSeenEvents(data);
      if (!eventsSettled) {
        eventsSettled = true;
        maybeReady();
      }
    });

    return () => {
      unsubNews?.();
      unsubEvents?.();
      setSeenReady(false);
    };
  }, [user]);

  const seenSlugs = useMemo(() => seenNews.map((item) => item.slug), [seenNews]);

  const seenEventOccurrenceIds = useMemo(
      () => seenEvents.map((item) => item.occurrenceId),
      [seenEvents],
  );

  useEffect(() => {
    if (!user || !seenReady) return;
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;

    let cancelled = false;

    (async () => {
      setFeedLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/news/unread", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ seenSlugs, seenEventOccurrenceIds }),
        });

        if (!res.ok) throw new Error("Kunne ikke hente oversikten.");

        const data = (await res.json()) as FetchState;
        if (cancelled) return;

        setItems(Array.isArray(data.items) ? data.items : []);
        setActiveIndex(0);
      } catch (err) {
        console.error(err);
        if (!cancelled) setError("Kunne ikke hente oversikten akkurat nå.");
      } finally {
        if (!cancelled) setFeedLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [seenEventOccurrenceIds, seenSlugs, seenReady, user]);

  useEffect(() => {
    if (!user) {
      hasFetchedRef.current = false;
      markedIdsRef.current.clear();
      setItems([]);
      setActiveIndex(0);
      setFeedLoading(null);
    }
  }, [user]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [activeIndex]);

  const unreadCount = items.length;
  const totalSlides = unreadCount > 0 ? unreadCount + 1 : 0;

  const getSlideContent = useCallback(
      (index: number): OverviewSlide | "completion" | null => {
        if (index < 0 || index >= totalSlides) return null;
        if (index === unreadCount) return "completion";
        return items[index] ?? null;
      },
      [items, totalSlides, unreadCount],
  );

  const markSlideSeen = useCallback(
      async (slide: OverviewSlide | null) => {
        if (!user || !slide) return;
        if (markedIdsRef.current.has(slide._id)) return;

        markedIdsRef.current.add(slide._id);

        try {
          if (slide.kind === "news") {
            const slug = slide.item.slug?.current?.trim();
            if (!slug) return;

            await markNewsSeen(user.uid, {
              slug,
              title: slide.item.title,
              excerpt: slide.item.excerpt ?? null,
            });
            return;
          }

          await markEventSeen(user.uid, {
            occurrenceId: slide.occurrenceId,
            eventId: slide.eventId,
            date: slide.date,
            title: slide.item.title,
            description: slide.item.description ?? null,
            location: slide.item.location ?? null,
            occurrenceDate: slide.item.occurrenceDate,
          });
        } catch (err) {
          markedIdsRef.current.delete(slide._id);
          console.error("Kunne ikke lagre sett innhold fra oversikt:", err);
        }
      },
      [user],
  );

  const getWidth = () => containerRef.current?.offsetWidth ?? window.innerWidth;

  const commitSlide = useCallback(
      async (nextIndex: number) => {
        if (isAnimatingRef.current) return;
        if (totalSlides === 0) return;

        const clamped = Math.max(0, Math.min(totalSlides - 1, nextIndex));
        const current = activeIndexRef.current;

        if (clamped === current) {
          await animate(x, 0, { type: "spring", stiffness: 500, damping: 50 });
          return;
        }

        isAnimatingRef.current = true;

        try {
          const width = getWidth();
          const dir = clamped > current ? -1 : 1;

          await animate(x, dir * width, {
            type: "spring",
            stiffness: 500,
            damping: 50,
          });

          const currentSlideContent = getSlideContent(current);
          if (currentSlideContent && currentSlideContent !== "completion") {
            void markSlideSeen(currentSlideContent);
          }

          x.set(0);
          setActiveIndex(clamped);
        } finally {
          isAnimatingRef.current = false;
        }
      },
      [getSlideContent, markSlideSeen, totalSlides, x],
  );

  const handleDragEnd = useCallback(
      (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        if (isAnimatingRef.current) return;

        const offset = info.offset.x;
        const velocity = info.velocity.x;
        const current = activeIndexRef.current;

        if (offset < -SWIPE_THRESHOLD || velocity < -SWIPE_VELOCITY) {
          void commitSlide(current + 1);
        } else if (offset > SWIPE_THRESHOLD || velocity > SWIPE_VELOCITY) {
          void commitSlide(current - 1);
        } else {
          void animate(x, 0, { type: "spring", stiffness: 500, damping: 50 });
        }
      },
      [commitSlide, x],
  );

  const goToIndex = useCallback(
      async (nextIndex: number) => {
        await commitSlide(nextIndex);
      },
      [commitSlide],
  );

  const paginate = useCallback(
      async (dir: number) => {
        await commitSlide(activeIndexRef.current + dir);
      },
      [commitSlide],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") void paginate(-1);
      if (e.key === "ArrowRight") void paginate(1);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [paginate]);

  const isLoading = authLoading || feedLoading === null || feedLoading === true;

  if (authLoading) {
    return (
        <main className="min-h-screen bg-white px-4 py-10 dark:bg-neutral-900">
          <div className="mx-auto flex min-h-[80vh] max-w-6xl items-center justify-center text-neutral-400">
            Laster…
          </div>
        </main>
    );
  }

  if (!user) {
    return (
        <main className="min-h-screen bg-white px-4 py-10 dark:bg-neutral-900">
          <div className="mx-auto flex min-h-[80vh] max-w-3xl flex-col items-center justify-center text-center">
            <h1 className="text-4xl font-semibold">Oversikt</h1>
            <p className="mt-4 text-neutral-500">
              Logg inn for å se nyheter og arrangementer du ikke har sett ennå.
            </p>
            <button
                type="button"
                onClick={signInWithGoogle}
                className="mt-8 rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
            >
              Logg inn med Google
            </button>
          </div>
        </main>
    );
  }

  const prevSlide = getSlideContent(activeIndex - 1);
  const currSlide = getSlideContent(activeIndex);
  const nextSlide = getSlideContent(activeIndex + 1);

  return (
      <main className="min-h-screen w-full overflow-x-hidden bg-white dark:bg-neutral-900">
        <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center">
          <div className="w-full text-gray-900 dark:text-neutral-100">
            <div className="pb-24 pt-10">
              {isLoading && (
                  <div className="flex min-h-[60vh] items-center justify-center text-neutral-400">
                    Laster…
                  </div>
              )}

              {!isLoading && error && (
                  <div className="mx-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/30 dark:text-red-200">
                    {error}
                  </div>
              )}

              {!isLoading && !error && unreadCount === 0 && (
                  <div className="flex min-h-[calc(85vh-6rem)] flex-col items-center justify-center px-6 py-12 text-center text-neutral-500">
                    <p className="mb-10 text-4xl">
                      Du er ajour. Ingen nye nyheter eller arrangementer i denne perioden.
                    </p>
                    <Button variant="primary" href="/">
                      Tilbake til forsiden
                    </Button>
                  </div>
              )}

              {!isLoading && totalSlides > 0 && (
                  <div ref={containerRef} className="overflow-hidden">
                    <motion.div
                        drag="x"
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.05}
                        dragMomentum={false}
                        dragDirectionLock
                        style={{ x, touchAction: "pan-y" }}
                        onDragEnd={handleDragEnd}
                        className="flex cursor-grab active:cursor-grabbing"
                    >
                      <div
                          className="min-h-[calc(85vh-6rem)] w-full shrink-0 px-6"
                          style={{ marginLeft: "-100%" }}
                      >
                        {prevSlide && (
                            <SlideContent
                                key={
                                  prevSlide === "completion"
                                      ? "prev-completion"
                                      : `prev-${prevSlide._id}`
                                }
                                slide={prevSlide}
                            />
                        )}
                      </div>

                      <div className="min-h-[calc(85vh-6rem)] w-full shrink-0 px-6">
                        <SlideContent
                            key={
                              currSlide === "completion"
                                  ? "current-completion"
                                  : currSlide?._id
                            }
                            slide={currSlide}
                        />
                      </div>

                      <div className="min-h-[calc(85vh-6rem)] w-full shrink-0 px-6">
                        {nextSlide && (
                            <SlideContent
                                key={
                                  nextSlide === "completion"
                                      ? "next-completion"
                                      : `next-${nextSlide._id}`
                                }
                                slide={nextSlide}
                            />
                        )}
                      </div>
                    </motion.div>
                  </div>
              )}
            </div>
          </div>

          {!isLoading && totalSlides > 1 && (
              <div className="fixed bottom-5 left-1/2 z-50 w-full max-w-full -translate-x-1/2 px-2 sm:px-4">
                <div className="mx-auto grid w-fit max-w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center rounded-full border border-black/10 bg-white/80 p-1 shadow-md backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/80">
                      <ArrowButton
                          direction="left"
                          onClick={() => void paginate(-1)}
                          disabled={activeIndex === 0}
                      />
                      <ArrowButton
                          direction="right"
                          onClick={() => void paginate(1)}
                          disabled={activeIndex === totalSlides - 1}
                      />
                    </div>
                  </div>

                  <div className="min-w-0 overflow-hidden rounded-full border border-black/10 bg-white/80 px-3 py-3 shadow-md backdrop-blur-xl sm:px-4 dark:border-white/10 dark:bg-neutral-900/80">
                    <div className="flex items-center justify-center gap-2 overflow-x-auto">
                      <ProgressDots
                          total={totalSlides}
                          active={activeIndex}
                          items={items}
                          onGoTo={(i) => void goToIndex(i)}
                      />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <Link
                        href="/user"
                        className="flex h-[46px] min-w-[46px] items-center justify-center rounded-full border border-black/10 bg-white/80 px-3 text-neutral-600 shadow-md backdrop-blur-xl transition hover:bg-white dark:border-white/10 dark:bg-neutral-900/80 dark:text-neutral-300 dark:hover:bg-neutral-800"
                        aria-label="Lukk"
                    >
                      <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                      >
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>
          )}
        </div>
      </main>
  );
}