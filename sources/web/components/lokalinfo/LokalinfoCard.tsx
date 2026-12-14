// components/lokalinfo/LokalinfoCard.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import Tag from "@/components/ui/Tag";

export type LokalinfoCardData = {
  _id: string;
  slug?: string | null;
  title: string;
  ingress: string;
  imageUrl?: string | null;
  kategori?: { title?: string | null } | null;
};

export default function LokalinfoCard({ item }: { item: LokalinfoCardData }) {
  return (
    <Link href={`/lokalinfo/${item.slug}`} className="block h-full">
      <article className="dark:bg-[#0f2f2d] bg-white rounded-lg border border-neutral-100 dark:border-neutral-900 overflow-hidden h-full flex flex-col">
        {item.imageUrl && (
          <div className="relative w-full h-48">
            <Image
              src={item.imageUrl}
              alt={item.title}
              fill
              className="object-cover"
            />
          </div>
        )}

        <div className="p-4 flex-1">
          <h3 className="text-lg font-semibold">{item.title}</h3>

          {item.kategori?.title && (
            <Tag className="mt-2">{item.kategori.title}</Tag>
          )}

          <p className="text-sm line-clamp-3 mt-2">{item.ingress}</p>
        </div>
      </article>
    </Link>
  );
}
