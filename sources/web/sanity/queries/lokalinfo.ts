// sanity/queries/lokalinfo.ts
import groq from "groq";

export const LOKALINFO_CARD_FIELDS = groq`
{
  _id,
  title,
  ingress,
  "slug": slug.current,
  "imageUrl": image.asset->url,
  link,
  "kategori": kategori->{ _id, title, slug }
}
`;

export const LOKALINFO_ALL_QUERY = groq`
*[_type == "lokalinfo"] | order(title asc)
${LOKALINFO_CARD_FIELDS}
`;

export const HIGHLIGHTED_LOKALINFO_QUERY = groq`
*[_type == "highlightedLokalinfo"][0]{
  title,
  displayComponent,
  "lokalinfoEntries": lokalinfoEntries[]->${LOKALINFO_CARD_FIELDS}
}
`;
