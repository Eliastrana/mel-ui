import groq from "groq";
import sanityClient from "@/lib/sanity";
import { DEMO, DEMO_SLUG } from "@/lib/opplev/sample";

/** "Opplev Øya": historiske lokasjoner med lyd, tekst og et område på kartet (Sanity-typen `historiskLokasjon`). */
export type LatLng = { lat: number; lng: number };
export type Area = { kind?: "circle" | "polygon"; center?: LatLng; radius?: number; points?: LatLng[] };
export type LyricLine = { start: number; text: string };
export type Moment = { start: number; imageUrl?: string | null; caption?: string | null; prompt?: string | null };

export type Opplev = {
    _id: string;
    slug: string;
    title: string;
    description?: string | null;
    imageUrl?: string | null;
    order?: number | null;
    audioUrl?: string | null;
    lyrics?: LyricLine[] | null;
    moments?: Moment[] | null;
    area?: Area | null;
    cooldownMinutes?: number | null;
    credits?: { role: string; name: string }[] | null;
    sourceNote?: string | null;
    body?: any[];
};

const FIELDS = groq`
  _id,
  title,
  "slug": slug.current,
  description,
  order,
  "imageUrl": image.asset->url,
  "audioUrl": audio.asset->url,
  "lyrics": lyrics[]{ start, text },
  "moments": moments[]{ start, caption, prompt, "imageUrl": image.asset->url },
  area,
  cooldownMinutes,
  "credits": credits[]{ role, name },
  sourceNote
`;

// Foreløpig vises bare steder som har lyd. Stedene uten lyd ligger i Sanity og kommer med igjen ved å fjerne `defined(audio.asset)`.
export const OPPLEV_ALL_QUERY = groq`*[_type == "historiskLokasjon" && defined(slug.current) && defined(audio.asset)] | order(coalesce(order, 999) asc, title asc){ ${FIELDS} }`;
export const OPPLEV_DETAIL_QUERY = groq`*[_type == "historiskLokasjon" && slug.current == $slug][0]{
  ${FIELDS},
  body[]{ ... }
}`;

export const fetchOpplevAll = async () => {
    const all = await sanityClient.fetch<Opplev[]>(OPPLEV_ALL_QUERY);
    return __DEV__ ? [...all, DEMO] : all;
};
export const fetchOpplev = async (slug: string) => {
    if (__DEV__ && slug === DEMO_SLUG) return DEMO;
    return sanityClient.fetch<Opplev | null>(OPPLEV_DETAIL_QUERY, { slug });
};

/** QR-koden kan være slugen alene, `meloyapp://opplev/<slug>` eller en meloya.no/opplev/<slug>-lenke som slutter på slugen. */
export function slugFromCode(raw: string): string | null {
    const s = raw.trim();
    if (!s) return null;
    const m = s.match(/(?:meloya(?:pp)?:\/\/opplev\/|meloya\.no\/(?:opplev|historie)\/)([a-z0-9æøå_-]+)/i);
    if (m) return decodeURIComponent(m[1]).toLowerCase();
    if (/^[a-z0-9æøå_-]{2,96}$/i.test(s)) return s.toLowerCase();
    return null;
}
