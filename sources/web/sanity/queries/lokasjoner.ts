// sanity/queries/locations.ts
import groq from "groq";

export const LOCATION_CARD_FIELDS = groq`
{
  _id,
  title,
  "slug": slug.current,
  description,
  "imageUrl": image.asset->url,
  "kategori": kategori->{ _id, title, slug },
  contactPerson,
  phone,
  email,
  address,
  link
}
`;

export const HIGHLIGHTED_LOCATIONS_QUERY = groq`
*[_type == "highlightedLocations"][0]{
  "locations": locations[]->${LOCATION_CARD_FIELDS}
}
`;

export const LOCATION_LIST_FIELDS = groq`
{
  _id,
  title,
  "slug": slug.current,
  description,
  latitude,
  longitude,
  "imageUrl": image.asset->url,
  kategori->{ _id, title, slug },
  contactPerson,
  phone,
  email,
  address,
  link
}
`;

export const LOCATIONS_AND_CATEGORIES_QUERY = groq`
{
  "locations": *[_type == "location"]|order(title asc)${LOCATION_LIST_FIELDS},
  "categories": *[_type == "kategori"]{ _id, title, slug }
}
`;
