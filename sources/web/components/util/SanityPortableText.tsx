// components/util/SanityPortableText.tsx
"use client";

import React from "react";
import Image from "next/image";
import {
  PortableText,
  type PortableTextComponents,
  type PortableTextComponentProps,
} from "@portabletext/react";
import type { PortableTextBlock } from "@portabletext/types";
import { urlFor } from "@/sanityImageUrl";
import PollBlock from "@/components/util/PollBlock";
import VideoGallery from "@/components/news/VideoGallery";
import EventRefBlock from "@/components/news/EventRefBlock";

interface SanityPortableTextProps {
  value: PortableTextBlock[];
}

interface ImageType {
  asset?: {
    _ref?: string;
    _type?: string;
  };
  alt?: string;
}

interface CodeType {
  code: string;
}

interface LinkType {
  href?: string;
}

type PollValue = {
  _key: string;
  question: string;
  options: { _key: string; label: string }[];
};

type VideoType = {
  url?: string;
  fileUrl?: string;
  caption?: string;
};

type GalleryType = {
  title?: string;
  items: {
    _key: string;
    caption?: string;
    url?: string;
    fileUrl?: string;
    posterUrl?: string;
  }[];
};

const getAttr = (code: string, attr: string) => {
  const m = code.match(new RegExp(`${attr}\\s*=\\s*["']([^"']+)["']`, "i"));
  return m?.[1] ?? null;
};

const parseIframe = (iframeCode: string) => {
  const code = (iframeCode || "").trim();
  const iframeTagMatch = code.match(/<iframe[\s\S]*?>/i);
  const tag = iframeTagMatch?.[0] ?? code;

  const src = getAttr(tag, "src");
  const widthStr = getAttr(tag, "width");
  const heightStr = getAttr(tag, "height");
  const allow = getAttr(tag, "allow");
  const title = getAttr(tag, "title");

  const width = widthStr ? Number(widthStr) : NaN;   // "100%" => NaN
  const height = heightStr ? Number(heightStr) : NaN;

  const ratio =
      Number.isFinite(width) && Number.isFinite(height) && width > 0
          ? (height / width) * 100
          : 56.25;

  return { src, ratio, allow, title, height: Number.isFinite(height) ? height : null };
};



const toEmbedUrl = (url: string) => {
  try {
    const u = new URL(url);

    // youtu.be/<id>
    if (u.hostname === "youtu.be") {
      const id = u.pathname.replace("/", "");
      return `https://www.youtube.com/embed/${id}`;
    }

    // youtube.com/watch?v=<id>
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
    }

    // vimeo.com/<id>
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (id) return `https://player.vimeo.com/video/${id}`;
    }

    // fallback (kan allerede være embed)
    return url;
  } catch {
    return url;
  }
};

const components: PortableTextComponents = {
  types: {
    image: ({ value }: PortableTextComponentProps<ImageType>) => {
      if (!value?.asset?._ref) return null;
      const imageUrl = urlFor(value).url();
      if (!imageUrl) return null;

      return (
          <figure className="my-8">
            <Image
                src={imageUrl}
                alt={value.alt || "Image"}
                className="w-full rounded-md"
                width={800}
                height={600}
                sizes="(max-width: 768px) 100vw, 768px"
            />
          </figure>
      );
    },

    code: ({ value }: PortableTextComponentProps<CodeType>) => (
        <pre className="my-8 overflow-x-auto border border-neutral-200 bg-neutral-50 p-4 text-sm leading-7 dark:border-neutral-800 dark:bg-neutral-950">
        <code>{value.code}</code>
      </pre>
    ),

    gallery: ({ value }: PortableTextComponentProps<GalleryType>) => {
      if (!value?.items?.length) return null;
      return <VideoGallery title={value.title} items={value.items} />;
    },


    eventRef: ({ value }: PortableTextComponentProps<{ event?: any }>) => <EventRefBlock event={value?.event} />,

    poll: ({ value }: PortableTextComponentProps<PollValue>) => {
      const pollId = `nyhet_poll_${value._key}`;
      const options = (value.options || []).map((opt) => ({
        id: opt._key,
        label: opt.label,
      }));

      return (
          <PollBlock pollId={pollId} question={value.question} options={options} />
      );
    },

    iframeEmbed: ({ value }) => {
      const parsed = parseIframe(value?.iframeCode || "");
      if (!parsed.src) return null;

      return (
          <div className="not-prose my-8">
            <div className="w-full overflow-hidden">
              {parsed.height ? (
                  <iframe
                      src={parsed.src}
                      title={value?.title || parsed.title || "Innebygd innhold"}
                      className="w-full"
                      style={{ height: `${parsed.height}px` }}
                      allow={parsed.allow || "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"}
                      allowFullScreen
                      loading="lazy"
                  />
              ) : (
                  <div className="relative w-full" style={{ paddingTop: `${parsed.ratio}%` }}>
                    <iframe
                        src={parsed.src}
                        title={value?.title || parsed.title || "Innebygd innhold"}
                        className="absolute inset-0 h-full w-full"
                        allow={parsed.allow || "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"}
                        allowFullScreen
                        loading="lazy"
                    />
                  </div>
              )}
            </div>
          </div>
      );
    },


    video: ({ value }: PortableTextComponentProps<VideoType>) => {
      const caption = value?.caption;

      // 1) Embed URL (YouTube/Vimeo/etc)
      if (value?.url) {
        const embedUrl = toEmbedUrl(value.url);

        return (
            <figure className="my-8">
              <div
                  className="relative w-full overflow-hidden"
                  style={{ paddingTop: "56.25%" }}
              >
                <iframe
                    src={embedUrl}
                    className="absolute inset-0 h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={caption || "Video"}
                />
              </div>
              {caption && (
                  <figcaption className="mt-3 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                    {caption}
                  </figcaption>
              )}
            </figure>
        );
      }



      // 2) Uploaded video file (fra GROQ)
      if (value?.fileUrl) {
        return (
            <figure className="my-8">
              <video
                  className="w-full"
                  controls
                  playsInline
                  preload="metadata"
                  src={value.fileUrl}
              />
              {caption && (
                  <figcaption className="mt-3 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                    {caption}
                  </figcaption>
              )}
            </figure>
        );
      }

      return null;
    },


  },

  marks: {
    link: ({
             children,
             value,
           }: {
      children: React.ReactNode;
      value?: LinkType;
    }) => {
      if (!value?.href) return <>{children}</>;
      const isInternal = value.href.startsWith("/");
      const rel = !isInternal ? "noreferrer noopener" : undefined;

      return (
          <a
              href={value.href}
              target={isInternal ? undefined : "_blank"}
              rel={rel}
              className="font-medium underline decoration-1 underline-offset-4 transition-colors hover:opacity-70 [overflow-wrap:anywhere]"
          >
            {children}
          </a>
      );
    },
  },

  block: {
    h1: ({ children }: PortableTextComponentProps<unknown>) => (
        <h1 className="my-10 text-balance text-3xl font-semibold leading-tight [overflow-wrap:anywhere] sm:text-4xl md:text-5xl lg:text-6xl">
          {children}
        </h1>
    ),
    h2: ({ children }: PortableTextComponentProps<unknown>) => (
        <h2 className="my-8 text-balance text-2xl font-semibold leading-tight [overflow-wrap:anywhere] sm:text-3xl md:text-4xl">
          {children}
        </h2>
    ),
    h3: ({ children }: PortableTextComponentProps<unknown>) => (
        <h3 className="my-6 text-balance text-xl font-semibold leading-snug [overflow-wrap:anywhere] sm:text-2xl md:text-3xl">
          {children}
        </h3>
    ),
    blockquote: ({ children }: PortableTextComponentProps<unknown>) => (
        <blockquote className="my-8 border-l-2 border-neutral-300 pl-5 text-base italic leading-8 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300 sm:text-[1.0625rem] sm:leading-9">
          {children}
        </blockquote>
    ),
    normal: ({ children }: PortableTextComponentProps<unknown>) => (
        <p className="my-5 text-[1rem] leading-8 text-neutral-700 [overflow-wrap:anywhere] sm:text-[1.0625rem] sm:leading-9 dark:text-neutral-300">
          {children}
        </p>
    ),
  },

  list: {
    bullet: ({ children }: PortableTextComponentProps<unknown>) => (
        <ul className="my-6 ml-5 list-disc space-y-2 text-[1rem] leading-8 text-neutral-700 sm:ml-6 sm:text-[1.0625rem] sm:leading-9 dark:text-neutral-300">
          {children}
        </ul>
    ),
    number: ({ children }: PortableTextComponentProps<unknown>) => (
        <ol className="my-6 ml-5 list-decimal space-y-2 text-[1rem] leading-8 text-neutral-700 sm:ml-6 sm:text-[1.0625rem] sm:leading-9 dark:text-neutral-300">
          {children}
        </ol>
    ),
  },

  listItem: {
    bullet: ({ children }: PortableTextComponentProps<unknown>) => (
        <li className="pl-1 [overflow-wrap:anywhere]">{children}</li>
    ),
    number: ({ children }: PortableTextComponentProps<unknown>) => (
        <li className="pl-1 [overflow-wrap:anywhere]">{children}</li>
    ),
  },
};

const SanityPortableText: React.FC<SanityPortableTextProps> = ({ value }) => {
  return (
    <div className="w-full [overflow-wrap:anywhere]">
      <PortableText value={value} components={components} />
    </div>
  );
};

export default SanityPortableText;
