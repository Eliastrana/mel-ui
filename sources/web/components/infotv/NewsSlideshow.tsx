// components/infotv/NewsSlideshow.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { Nyhet } from "@/types/sanity";
import { urlFor } from "@/sanityImageUrl";
import Image from "next/image";
import Link from "next/link";

const VISIBLE_COUNT = 3;
const SLIDE_DURATION_MS = 20000; // 20 sek per "side" med 3 nyheter

type Props = {
  nyheter: Nyhet[];
};

const NewsSlideshow: React.FC<Props> = ({ nyheter }) => {
  const [startIndex, setStartIndex] = useState(0);

  const sorted = useMemo(
    () =>
      [...nyheter].sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
      ),
    [nyheter],
  );

  const showAll = sorted.length <= VISIBLE_COUNT;

  useEffect(() => {
    if (showAll || sorted.length === 0) return;

    const id = setInterval(() => {
      setStartIndex((prev) => (prev + VISIBLE_COUNT) % sorted.length);
    }, SLIDE_DURATION_MS);

    return () => clearInterval(id);
  }, [showAll, sorted.length]);

  if (sorted.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-neutral-400">
        Ingen nyheter publisert.
      </div>
    );
  }

  const visible = showAll
    ? sorted
    : Array.from({ length: VISIBLE_COUNT }, (_, i) => {
        const idx = (startIndex + i) % sorted.length;
        return sorted[idx];
      });

  return (
    <div className="flex h-full w-full flex-row gap-4">
      {visible.map((current) => (
        <Link
          key={current._id}
          href={`/nyhet/${current.slug.current}`}
          className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white text-neutral-900 shadow-md hover:shadow-lg transition-shadow dark:bg-[#121212] dark:text-white"
        >
          {current.mainImage && (
            <div className="relative w-full h-28 md:h-60">
              <Image
                src={urlFor(current.mainImage).width(2000).height(1200).url()}
                alt={current.title}
                fill
                className="object-cover"
              />
            </div>
          )}

          <div className="flex flex-1 flex-col p-3">
            <div className="mb-1 flex items-start justify-between gap-2">
              <div className="pr-2">
                <h3 className="text-base md:text-lg font-semibold leading-tight line-clamp-2">
                  {current.title}
                </h3>
                <p className="text-[11px] text-neutral-500">
                  {new Date(current.publishedAt).toLocaleDateString("nb-NO")}
                </p>
              </div>
              {current.journalist?.image && (
                <Image
                  src={urlFor(current.journalist.image).url()}
                  alt={current.journalist.name}
                  width={32}
                  height={32}
                  className="h-8 w-8 rounded-lg object-cover"
                />
              )}
            </div>

            <p className="mt-1 line-clamp-3 text-xs md:text-sm">
              {current.excerpt?.length > 130
                ? current.excerpt.slice(0, 130) + "..."
                : current.excerpt}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
};

export default NewsSlideshow;
