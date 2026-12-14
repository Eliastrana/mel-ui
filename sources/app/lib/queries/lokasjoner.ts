import groq from "groq";
import sanityClient from "@/lib/sanity";
import { shortCategory } from "@/lib/queries/news";

/** The site's "Turisme" section is the `location` document type in Sanity. */
export type PlaceCardData = {
    _id: string;
    slug: string;
    title: string;
    description?: string | null;
    imageUrl?: string | null;
    kategori?: string | null;
    latitude?: number | null;
    longitude?: number | null;
};

export type PlaceDetail = PlaceCardData & {
    contactPerson?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    link?: string | null;
    body?: any[];
};

const LIST_FIELDS = groq`
{
  _id,
  title,
  "slug": slug.current,
  description,
  latitude,
  longitude,
  "imageUrl": image.asset->url,
  "kategori": kategori->title
}
`;

export const PLACES_ALL_QUERY = groq`
*[_type == "location" && defined(slug.current)] | order(title asc)
${LIST_FIELDS}
`;

export const PLACE_DETAIL_QUERY = groq`
*[_type == "location" && slug.current == $slug][0]{
  _id,
  title,
  "slug": slug.current,
  description,
  latitude,
  longitude,
  "imageUrl": image.asset->url,
  "kategori": kategori->title,
  contactPerson,
  phone,
  email,
  address,
  link,
  body[]{
    ...,
    _type == "iframeEmbed" => { _type, _key, title, iframeCode },
    _type == "video" => { ..., "fileUrl": file.asset->url },
    _type == "gallery" => { ..., items[]{ ..., "fileUrl": file.asset->url, "posterUrl": poster.asset->url } }
  }
}
`;

const tidy = <T extends { title: string; kategori?: string | null }>(p: T): T => ({ ...p, title: p.title?.trim(), kategori: shortCategory(p.kategori) ?? null });

export async function fetchPlacesAll() {
    return (await sanityClient.fetch<PlaceCardData[]>(PLACES_ALL_QUERY)).map(tidy);
}

export async function fetchPlaceDetail(slug: string) {
    const d = await sanityClient.fetch<PlaceDetail | null>(PLACE_DETAIL_QUERY, { slug });
    return d ? tidy(d) : null;
}

export const placeShareUrl = (slug: string) => `https://www.meloya.no/lokasjoner/${slug}`;
