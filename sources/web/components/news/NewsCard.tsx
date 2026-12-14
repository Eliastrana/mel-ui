// components/news/NewsCard.tsx
import Link from "next/link";
import NewsCardUI from "@/design-system/news/NewsCardUI";

export type NewsCardData = {
  _id: string;
  title: string;
  slug: string;
  publishedAt: string;
  excerpt?: string;
  kategori?: string;
  mainImageUrl?: string;
  journalist?: { name?: string; imageUrl?: string };
};

export default function NewsCard({
                                   nyhet,
                                   clamp = 100,
                                 }: {
  nyhet: NewsCardData;
  clamp?: number;
}) {
  const href = `/nyhet/${nyhet.slug}`;

  return (
      <Link href={href} className="h-full">
        <NewsCardUI
            title={nyhet.title}
            dateLabel={new Date(nyhet.publishedAt).toLocaleDateString("no-NO")}
            imageUrl={nyhet.mainImageUrl ?? null}
            imageAlt={nyhet.title}
            category={nyhet.kategori ?? null}
            excerpt={nyhet.excerpt ?? null}
            authorName={nyhet.journalist?.name ?? null}
            authorImageUrl={nyhet.journalist?.imageUrl ?? null}
            clamp={clamp}
        />
      </Link>
  );
}
