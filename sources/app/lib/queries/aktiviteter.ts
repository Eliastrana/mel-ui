import groq from "groq";

export const AKTIVITET_FIELDS = groq`
{
  _id,
  title,
  description,
  date,
  endTime,
  isRecurring,
  recurrence,
  location,
  ticketsEnabled,
  ticketPrice,
  ticketCapacity,
  ticketShowCounts,
  ticketTypes[]{ name, price },
  "imageUrl": image.asset->url
}
`;

export const AKTIVITETER_FOR_RANGE_PLUS_RECURRING_QUERY = groq`
*[_type == "aktiviteter" && (
  isRecurring == true ||
  (!isRecurring && date >= $startDate && date <= $endDate)
)]
| order(date asc)
${AKTIVITET_FIELDS}
`;

export const AKTIVITET_BY_ID_QUERY = groq`
*[_type == "aktiviteter" && _id in [$pubId, $draftId]][0]
${AKTIVITET_FIELDS}
`;

export const AKTIVITET_BY_SLUG_OR_ID_QUERY = groq`
*[
  (_type == "aktiviteter" && slug.current == $slug) || _id == $slug
][0]
${AKTIVITET_FIELDS}
`;

/** Events that do not repeat, from a given moment on. Whether one is already over is decided in the app, from its end time. */
export const AKTIVITETER_ONE_OFF_FROM_QUERY = groq`
*[_type == "aktiviteter" && !(isRecurring == true) && date >= $from && date <= $to]
| order(date asc)
${AKTIVITET_FIELDS}
`;
