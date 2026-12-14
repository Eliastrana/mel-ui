import groq from "groq";
import sanityClient, { sanityLive } from "@/lib/sanity";
import type { NewsCardData } from "@/components/news/NewsCard";

export const NEWS_CARD_FIELDS = groq`
{
  _id,
  title,
  "slug": slug.current,
  publishedAt,
  excerpt,
  "kategori": kategori->title,
  "mainImageUrl": mainImage.asset->url,
  "journalist": {
    "name": journalist->name,
    "imageUrl": journalist->image.asset->url
  }
}
`;

export const NEWS_ALL_QUERY = groq`
*[_type == "nyhet"]
| order(publishedAt desc)
${NEWS_CARD_FIELDS}
`;

/** One page of news, optionally narrowed by category title and a search text (both filtered on the server). */
export const NEWS_PAGE_QUERY = groq`
*[_type == "nyhet" && ($cat == "" || kategori->title == $cat) && ($q == "" || title match $q || excerpt match $q)]
| order(publishedAt desc)[$from...$to]
${NEWS_CARD_FIELDS}
`;

export const NEWS_CATEGORIES_QUERY = groq`array::unique(*[_type == "nyhet" && defined(kategori)].kategori->title)`;

export const NEWS_LATEST_QUERY = groq`
*[_type == "nyhet"]
| order(publishedAt desc)[0...$limit]
${NEWS_CARD_FIELDS}
`;

export const NEWS_BY_SLUG_QUERY = groq`
*[_type == "nyhet" && slug.current == $slug][0]{
  title,
  publishedAt,
  excerpt,
  "mainImageUrl": mainImage.asset->url,
  body
}
`;

export const NEWS_DETAIL_QUERY = groq`
*[_type == "nyhet" && slug.current == $slug][0]{
  _id,
  title,
  "slug": slug.current,
  publishedAt,
  excerpt,
  "kategori": kategori->title,
  mainImage,
  "mainImageUrl": mainImage.asset->url,
  journalist->{name, bio, image},
  "journalistImageUrl": journalist->image.asset->url,
  body[]{
    ...,
    _type == "iframeEmbed" => { _type, _key, title, iframeCode },
    _type == "video" => { ..., "fileUrl": file.asset->url },
    _type == "eventRef" => {
      _type, _key,
      "event": event->{ _id, title, description, date, endTime, isRecurring, recurrence, location, "imageUrl": image.asset->url }
    },
    _type == "gallery" => {
      ...,
      items[]{
        ...,
        "fileUrl": file.asset->url,
        "posterUrl": poster.asset->url
      }
    }
  }
}
`;

/** Long organisation names are shown by their short form. */
export function shortCategory(name?: string | null) {
    if (!name) return name ?? undefined;
    return /^meløy ungdoms.*[–-]\s*MUIL$/i.test(name.trim()) ? "MUIL" : name;
}

const withShortCategory = <T extends { kategori?: string | null }>(n: T): T => (n ? { ...n, kategori: shortCategory(n.kategori) } : n);

export async function fetchNewsDetail(slug: string) {
    return withShortCategory(await sanityLive.fetch<any>(NEWS_DETAIL_QUERY, { slug }));
}

export async function fetchNewsAll() {
    return (await sanityClient.fetch<NewsCardData[]>(NEWS_ALL_QUERY)).map(withShortCategory);
}

export async function fetchNewsPage({ from, limit, category = "", search = "" }: { from: number; limit: number; category?: string; search?: string }) {
    // "foo bar" matches words starting with foo and bar.
    const q = search.trim().split(/\s+/).filter(Boolean).map((w) => `${w.replace(/[*"]/g, "")}*`).join(" ");
    const rows = await sanityClient.fetch<NewsCardData[]>(NEWS_PAGE_QUERY, { from, to: from + limit, cat: category, q });
    return rows.map(withShortCategory);
}

/** Category titles in use, as stored (the chips show their short form). */
export async function fetchNewsCategories() {
    return (await sanityClient.fetch<(string | null)[]>(NEWS_CATEGORIES_QUERY)).filter((c): c is string => !!c).sort((a, b) => a.localeCompare(b, "nb"));
}

export async function fetchNewsLatest(limit: number) {
    return (await sanityClient.fetch<NewsCardData[]>(NEWS_LATEST_QUERY, { limit })).map(withShortCategory);
}

export async function fetchNewsBySlug(slug: string) {
    return sanityClient.fetch<any>(NEWS_BY_SLUG_QUERY, { slug });
}
