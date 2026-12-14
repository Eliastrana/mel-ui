"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Button from "@/design-system/ui/Button";

type GalleryItem = {
    _key: string;
    caption?: string;
    url?: string; // embed
    fileUrl?: string; // uploaded
    posterUrl?: string;
};

type Props = {
    title?: string;
    items: GalleryItem[];
};

const toEmbedUrl = (url: string, autoplay: boolean) => {
    try {
        const u = new URL(url);

        if (u.hostname === "youtu.be") {
            const id = u.pathname.replace("/", "");
            return `https://www.youtube.com/embed/${id}?autoplay=${
                autoplay ? 1 : 0
            }&mute=1&playsinline=1`;
        }

        if (u.hostname.includes("youtube.com")) {
            const id = u.searchParams.get("v");
            if (id) {
                return `https://www.youtube.com/embed/${id}?autoplay=${
                    autoplay ? 1 : 0
                }&mute=1&playsinline=1`;
            }
        }

        if (u.hostname.includes("vimeo.com")) {
            const id = u.pathname.split("/").filter(Boolean)[0];
            if (id) {
                return `https://player.vimeo.com/video/${id}?autoplay=${
                    autoplay ? 1 : 0
                }&muted=1`;
            }
        }

        return url;
    } catch {
        return url;
    }
};

export default function VideoGallery({ title, items }: Props) {
    const [active, setActive] = useState(0);

    // "Muted" state for uploaded <video> elements
    const [isMuted, setIsMuted] = useState(true);

    // Once the user hits play, we treat it as "continue playing when navigating"
    const [shouldAutoPlayNext, setShouldAutoPlayNext] = useState(false);

    // We store the user's sound preference after the first play
    // If true: next videos should try to play WITH sound (gesture-based)
    const [soundOn, setSoundOn] = useState(false);

    const startX = useRef<number | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffsetPx, setDragOffsetPx] = useState(0);

    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

    const clamp = (n: number) => Math.max(0, Math.min(items.length - 1, n));

    const tryPlayActiveVideo = (index: number) => {
        const v = videoRefs.current[index];
        if (!v) return;

        // If user has opted into sound (via play), attempt sound-on.
        // This will work best when called from a user gesture (swipe end / button click).
        v.muted = !soundOn;

        v.play().catch(() => {
            // If browser blocks sound autoplay, fallback to muted autoplay attempt
            v.muted = true;
            v.play().catch(() => {});
        });
    };

    const activate = (idx: number, opts?: { play?: boolean }) => {
        const nextIndex = clamp(idx);

        // Pause everything else immediately
        videoRefs.current.forEach((v, i) => {
            if (!v) return;
            if (i !== nextIndex) v.pause();
        });

        setActive(nextIndex);

        // If we want to keep playing while navigating, attempt play right away
        // IMPORTANT: this function should be called from gesture handlers for best sound support.
        if (opts?.play) {
            tryPlayActiveVideo(nextIndex);
        }
    };

    const goTo = (idx: number) => activate(idx, { play: shouldAutoPlayNext });
    const next = () => activate(active + 1, { play: shouldAutoPlayNext });
    const prev = () => activate(active - 1, { play: shouldAutoPlayNext });

    // Keep active video muted state in sync (when user toggles mute)
    useEffect(() => {
        const current = videoRefs.current[active];
        if (!current) return;

        // If user explicitly toggled sound off/on via button, respect that.
        // If soundOn=true -> isMuted should be false (we keep both aligned)
        current.muted = isMuted;
    }, [active, isMuted]);

    const onPointerDown = (e: React.PointerEvent) => {
        setIsDragging(true);
        startX.current = e.clientX;
        setDragOffsetPx(0);
    };

    const onPointerMove = (e: React.PointerEvent) => {
        if (!isDragging || startX.current == null) return;
        setDragOffsetPx(e.clientX - startX.current);
    };

    const endDrag = () => {
        if (!isDragging) return;

        const threshold = 60;
        if (dragOffsetPx > threshold) {
            activate(active - 1, { play: shouldAutoPlayNext });
        } else if (dragOffsetPx < -threshold) {
            activate(active + 1, { play: shouldAutoPlayNext });
        }

        setIsDragging(false);
        setDragOffsetPx(0);
        startX.current = null;
    };

    const trackStyle = useMemo(() => {
        const base = -active * 100;
        const dragPct = Math.max(-15, Math.min(15, (dragOffsetPx / 400) * 100));
        const translate = base + dragPct;

        return {
            transform: `translateX(${translate}%)`,
            transition: isDragging ? "none" : "transform 200ms ease",
        } as React.CSSProperties;
    }, [active, dragOffsetPx, isDragging]);

    const toggleMute = () => {
        setSoundOn((prevSoundOn) => {
            const nextSoundOn = !prevSoundOn;

            // Keep isMuted in sync with soundOn
            setIsMuted(!nextSoundOn);

            // Apply instantly on current video
            const v = videoRefs.current[active];
            if (v) v.muted = !nextSoundOn;

            return nextSoundOn;
        });
    };

    return (
        <section className="my-8">
            <div className="md:flex justify-between mb-2 items-center gap-4">
                {title && <h3 className="mb-3 md:mb-0 text-xl font-semibold">{title}</h3>}

                <Button variant={"secondary"} type={"button"} onClick={toggleMute}>
                    {soundOn ?
                        <span className="material-symbols-outlined">volume_up</span>
                        :
                        <span className="material-symbols-outlined">volume_off</span>
                    }
                </Button>
            </div>

            <div className="relative">
                <div
                    className="overflow-hidden rounded-lg touch-pan-y select-none"
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onPointerLeave={endDrag}
                >
                    <div className="flex w-full" style={trackStyle}>
                        {items.map((item, idx) => {
                            const isActiveSlide = idx === active;

                            return (
                                <div key={item._key} className="w-full shrink-0">
                                    <div className="w-full">
                                        <div className="relative w-full aspect-video overflow-hidden rounded-lg bg-black h-96 md:h-[600px]">
                                            {item.fileUrl ? (
                                                <video
                                                    ref={(el) => {
                                                        videoRefs.current[idx] = el;
                                                    }}
                                                    className="absolute inset-0 h-full w-full object-cover"
                                                    controls
                                                    playsInline
                                                    preload="metadata"
                                                    muted={isMuted}
                                                    poster={item.posterUrl}
                                                    src={item.fileUrl}
                                                    onPlay={() => {
                                                        // User gesture: enable "keep playing" + enable sound
                                                        setShouldAutoPlayNext(true);
                                                        setSoundOn(true);
                                                        setIsMuted(false);

                                                        const v = videoRefs.current[idx];
                                                        if (v) v.muted = false;
                                                    }}
                                                />
                                            ) : item.url ? (
                                                <iframe
                                                    key={`${item._key}-${isActiveSlide ? "active" : "inactive"}`}
                                                    src={toEmbedUrl(item.url, isActiveSlide && shouldAutoPlayNext)}
                                                    className="absolute inset-0 h-full w-full"
                                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                    allowFullScreen
                                                    title={item.caption || `Video ${idx + 1}`}
                                                />
                                            ) : null}
                                        </div>

                                        {item.caption && (
                                            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                                                {item.caption}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Desktop buttons + dots */}
                <div className="mt-4 hidden items-center justify-center gap-3 md:flex">
                    <Button type={"button"} onClick={prev} disabled={active === 0}>
                        Forrige
                    </Button>

                    <div className="flex items-center gap-2">
                        {items.map((_, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => goTo(i)}
                                className={`h-2.5 w-2.5 rounded-full ${
                                    i === active
                                        ? "bg-gray-900 dark:bg-gray-100"
                                        : "bg-gray-300 dark:bg-gray-700"
                                }`}
                                aria-label={`Gå til video ${i + 1}`}
                            />
                        ))}
                    </div>

                    <Button type={"button"} onClick={next} disabled={active === items.length - 1}>
                        Neste
                    </Button>
                </div>

                {/* Mobile dots */}
                <div className="mt-4 flex items-center justify-center gap-2 md:hidden">
                    {items.map((_, i) => (
                        <button
                            key={i}
                            type="button"
                            onClick={() => goTo(i)}
                            className={`h-2.5 w-2.5 rounded-full ${
                                i === active
                                    ? "bg-gray-900 dark:bg-gray-100"
                                    : "bg-gray-300 dark:bg-gray-700"
                            }`}
                            aria-label={`Gå til video ${i + 1}`}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}
