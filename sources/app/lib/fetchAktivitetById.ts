// app/utils/fetchAktivitetById.ts

import { sanityLive } from "@/lib/sanity";
import {AKTIVITET_BY_ID_QUERY} from "@/lib/queries/aktiviteter";

export async function fetchAktivitetById(id: string) {
  const pubId = String(id).replace(/^drafts\./, "");
  const draftId = `drafts.${pubId}`;

  return sanityLive.fetch(AKTIVITET_BY_ID_QUERY, { pubId, draftId });
}
