"use client";

import React from "react";
import Image from "next/image";
import { PortableTextBlock } from "@portabletext/types";
import type { Nyhet } from "@/types/sanity";
import ZoomableImage from "@/components/util/ZoomableImage";
import ViewCounter from "@/components/ViewCounter";
import Reactions from "@/components/util/Reactions";
import Tag from "@/components/ui/Tag";
import SanityPortableText from "@/components/util/SanityPortableText";
import Comments from "@/components/util/Comments";
import ContentTypeIndicator from "@/components/ui/ContentTypeIndicator";
import NewsViewTracker from "@/components/news/NewsViewTracker";
import { urlFor } from "@/sanityImageUrl";

type Props = {
  nyhet: Nyhet;
  className?: string;
  trackView?: boolean;
};

export default function NewsArticleContent({
  nyhet,
  className = "container mx-auto px-4 py-20",
  trackView = true,
}: Props) {
  const articleCounterId = `news:${nyhet.slug.current}`;
  const occurrenceId = `nyhet_${nyhet.slug.current}`;

  return (
    <div className={className}>
      <div className="flex items-center gap-4 mb-4 animate-right">
        <ContentTypeIndicator
          word={`Nyhet${nyhet.kategori ? ` / ${nyhet.kategori}` : ""}`}
          color="#0e6b63"
        />
      </div>

      {nyhet.mainImage && (
        <ZoomableImage image={nyhet.mainImage} alt={nyhet.title} />
      )}

      {trackView && (
        <NewsViewTracker
          slug={nyhet.slug.current}
          title={nyhet.title}
          excerpt={nyhet.excerpt ?? null}
        />
      )}

      <ViewCounter
        displayCounterId={articleCounterId}
        incrementCounters={["global:site", articleCounterId]}
      />

      <Reactions occurrenceId={occurrenceId} />

      <h1 className="md:text-6xl text-4xl mb-4">{nyhet.title}</h1>

      <h3 className="md:text-2xl text-xl mb-4">{nyhet.excerpt}</h3>

      <div className="flex gap-4 mb-4">
        <p className="text-base">
          {new Date(nyhet.publishedAt).toLocaleDateString("no-NO")}
        </p>
        <Tag>{nyhet.kategori}</Tag>
      </div>

      <div className="flex items-center mb-4 gap-4">
        {nyhet.journalist?.image && (
          <Image
            src={urlFor(nyhet.journalist.image).url()}
            alt={nyhet.journalist.name}
            className="md:w-20 md:h-20 h-20 w-20 rounded-lg object-cover"
            width={200}
            height={200}
          />
        )}

        <div>
          <p className="text-2xl font-semibold">{nyhet.journalist?.name}</p>
          <p className="text-gray-600 dark:text-gray-400">
            {nyhet.journalist?.bio}
          </p>
        </div>
      </div>

      <div className="prose max-w-2xl mx-auto mt-20">
        {nyhet.body && (
          <SanityPortableText value={nyhet.body as PortableTextBlock[]} />
        )}
      </div>

      <div className="max-w-2xl mx-auto mt-12">
        <Comments occurrenceId={occurrenceId} />
      </div>
    </div>
  );
}
