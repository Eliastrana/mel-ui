import groq from "groq";
import sanityClient from "@/lib/sanity";
import { shortCategory } from "@/lib/queries/news";

/** Same fields the website's lokalinfo cards use. */
export type LokalinfoCardData = {
    _id: string;
    slug?: string | null;
    title: string;
    ingress?: string | null;
    imageUrl?: string | null;
    link?: string | null;
    kategori?: string | null;
};

export type LokalinfoContact = { name?: string; phone?: string; email?: string; description?: string };

export type LokalinfoDetail = LokalinfoCardData & {
    body?: any[];
    contactPerson?: LokalinfoContact | null;
};

const CARD_FIELDS = groq`
{
  _id,
  title,
  ingress,
  "slug": slug.current,
  "imageUrl": image.asset->url,
  link,
  "kategori": kategori->title
}
`;

export const LOKALINFO_ALL_QUERY = groq`
*[_type == "lokalinfo" && defined(slug.current)] | order(title asc)
${CARD_FIELDS}
`;

/** The entries the site features on its front page. */
export const LOKALINFO_HIGHLIGHTED_QUERY = groq`
*[_type == "highlightedLokalinfo"][0]{
  title,
  "entries": lokalinfoEntries[]->${CARD_FIELDS}
}
`;

export const LOKALINFO_DETAIL_QUERY = groq`
*[_type == "lokalinfo" && slug.current == $slug][0]{
  _id,
  title,
  ingress,
  "slug": slug.current,
  "imageUrl": image.asset->url,
  link,
  "kategori": kategori->title,
  contactPerson{ name, phone, email, description },
  body[]{
    ...,
    _type == "iframeEmbed" => { _type, _key, title, iframeCode },
    _type == "video" => { ..., "fileUrl": file.asset->url },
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

const tidy = <T extends { kategori?: string | null; title: string; ingress?: string | null }>(n: T): T => ({
    ...n,
    title: n.title?.trim(),
    kategori: shortCategory(n.kategori) ?? null,
});

export async function fetchLokalinfoAll() {
    return (await sanityClient.fetch<LokalinfoCardData[]>(LOKALINFO_ALL_QUERY)).map(tidy);
}

export async function fetchLokalinfoHighlighted() {
    const data = await sanityClient.fetch<{ title?: string; entries?: LokalinfoCardData[] } | null>(LOKALINFO_HIGHLIGHTED_QUERY);
    return { title: "Fremhevet", entries: (data?.entries ?? []).filter((e) => e?.slug).map(tidy) };
}

export async function fetchLokalinfoDetail(slug: string) {
    const d = await sanityClient.fetch<LokalinfoDetail | null>(LOKALINFO_DETAIL_QUERY, { slug });
    return d ? tidy(d) : null;
}

export const lokalinfoShareUrl = (slug: string) => `https://www.meloya.no/lokalinfo/${slug}`;
