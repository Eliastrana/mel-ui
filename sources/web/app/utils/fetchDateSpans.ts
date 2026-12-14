// app/utils/fetchDateSpans.ts
import { DateSpan } from "@/types/DateSpan";
import client from "@/SanityClient";

export async function fetchDateSpans(
  start: string,
  end: string,
): Promise<DateSpan[]> {
  const query = `*[_type == "datePage" && startDate <= $end && endDate >= $start] | order(startDate asc){
    _id,
    title,
    description,
    startDate,
    endDate,
    "imageUrl": image.asset->url
  }`;
  const params = { start, end };
  return client.fetch(query, params);
}
