"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  subscribeMeloydaganEditorStatus,
  subscribeMeloydaganNewsBySlug,
  type MeloydaganNews,
} from "@/lib/meloydagan";

function formatNewsDate(date?: Date) {
  if (!date) return "";

  return new Intl.DateTimeFormat("no-NO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function renderNewsBody(body: string) {
  return body
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph, index) => (
      <p
        key={`${index}-${paragraph.slice(0, 24)}`}
        className="text-[1rem] leading-8 text-neutral-700 [overflow-wrap:anywhere] sm:text-[1.0625rem] sm:leading-9 dark:text-neutral-300"
      >
        {paragraph}
      </p>
    ));
}

export default function MeloydaganNewsPageClient({
  slug,
}: {
  slug: string;
}) {
  const { user } = useAuth();
  const [newsItem, setNewsItem] = useState<MeloydaganNews | null | undefined>(
    undefined,
  );
  const [isEditor, setIsEditor] = useState(false);

  useEffect(() => {
    return subscribeMeloydaganNewsBySlug(slug, setNewsItem);
  }, [slug]);

  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeMeloydaganEditorStatus(user.uid, setIsEditor);
    return () => unsubscribe();
  }, [user]);

  if (newsItem === undefined) {
    return (
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-24 sm:px-6 sm:pt-28 md:pt-36">
        <div className="border border-neutral-200 bg-white px-6 py-12 text-center text-sm text-neutral-500 shadow-sm dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
          Laster nyhet...
        </div>
      </main>
    );
  }

  if (!newsItem) {
    return (
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-24 sm:px-6 sm:pt-28 md:pt-36">
        <div className="border border-neutral-200 bg-white px-6 py-12 text-center shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
          <h1 className="text-3xl font-semibold text-neutral-950 dark:text-neutral-50">
            Fant ikke nyheten
          </h1>
          <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-300">
            Nyhetssaken finnes ikke eller er ikke publisert.
          </p>
          <Link
            href="/stillefjerding"
            className="mt-6 inline-flex border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
          >
            Tilbake til Stillefjerding
          </Link>
        </div>
      </main>
    );
  }

  const canEdit = Boolean(user && isEditor);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-24 sm:px-6 sm:pt-28 md:pt-36">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/stillefjerding"
          className="inline-flex border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
        >
          Tilbake til Stillefjerding
        </Link>

        {canEdit && (
          <Link
            href="/stillefjerding/opprett"
            className="inline-flex border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
          >
            Rediger innhold
          </Link>
        )}
      </div>

      <article className="mt-8">
        {newsItem.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={newsItem.imageUrl}
            alt={newsItem.title}
            className="aspect-[4/3] w-full object-cover sm:aspect-[16/10] lg:aspect-[16/9]"
          />
        )}

        <div className="mx-auto mt-6 max-w-3xl sm:mt-8">
          {newsItem.createdAt && (
            <p className="text-xs uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400">
              {formatNewsDate(newsItem.createdAt)}
            </p>
          )}
          <h1 className="mt-4 text-balance text-3xl font-semibold leading-tight text-neutral-950 [overflow-wrap:anywhere] sm:text-4xl md:text-5xl lg:text-6xl dark:text-neutral-50">
            {newsItem.title}
          </h1>
          <p className="mt-6 max-w-2xl text-pretty text-base leading-8 text-neutral-700 [overflow-wrap:anywhere] sm:text-lg sm:leading-9 dark:text-neutral-200">
            {newsItem.description}
          </p>

          <div className="mt-10 border-t border-neutral-200 pt-8 dark:border-neutral-800">
            <div className="space-y-6">
              {renderNewsBody(newsItem.body)}
            </div>
          </div>
        </div>
      </article>
    </main>
  );
}
