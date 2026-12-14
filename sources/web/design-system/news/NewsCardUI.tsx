// components/design-system/news/NewsCardUI.tsx
"use client";

import React from "react";
import Image from "next/image";
import Tag from "@/components/ui/Tag";

export type NewsCardUIProps = {
    title: string;
    dateLabel: string;

    imageUrl?: string | null;
    imageAlt?: string;

    category?: string | null;
    excerpt?: string | null;

    authorName?: string | null;
    authorImageUrl?: string | null;

    clamp?: number;
};

function truncate(text = "", max = 100) {
    return text.length <= max ? text : text.slice(0, max) + "...";
}

export default function NewsCardUI({
                                       title,
                                       dateLabel,
                                       imageUrl,
                                       imageAlt,
                                       category,
                                       excerpt,
                                       authorName,
                                       authorImageUrl,
                                       clamp = 100,
                                   }: NewsCardUIProps) {
    return (
        <article className="h-full rounded-2xl overflow-hidden border dark:border-neutral-800 shadow-sm transition-shadow bg-white dark:bg-[#0f2f2d] flex flex-col">
            {imageUrl ? (
                <div className="relative w-full max-h-64 h-64 overflow-hidden shrink-0">
                    <Image
                        src={imageUrl}
                        alt={imageAlt ?? title}
                        fill
                        sizes="(min-width: 768px) 33vw, 100vw"
                        className="object-cover"
                        priority={false}
                    />
                </div>
            ) : null}

            <div className="p-4 flex-grow">
                <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="min-w-0">
                        <p className="text-2xl font-semibold break-words">{title}</p>
                        <p className="text-sm opacity-80">{dateLabel}</p>
                    </div>

                    {authorImageUrl ? (
                        <Image
                            src={authorImageUrl}
                            alt={authorName ?? "Journalist"}
                            width={48}
                            height={48}
                            className="w-12 h-12 rounded-lg object-cover shrink-0"
                        />
                    ) : null}
                </div>

                {category ? <Tag className="mt-2 mb-2">{category}</Tag> : null}

                {excerpt ? <p>{truncate(excerpt, clamp)}</p> : null}
            </div>
        </article>
    );
}
