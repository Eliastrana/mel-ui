import groq from "groq";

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

// Parametrisk “latest N”
export const NEWS_LATEST_QUERY = groq`
*[_type == "nyhet"]
| order(publishedAt desc)[0...$limit]
${NEWS_CARD_FIELDS}
`;
