import sanityClient from "@/SanityClient";
import { Aktiviteter } from "@/types/aktiviteter";
import { AKTIVITETER_FOR_RANGE_PLUS_RECURRING_QUERY } from "@/sanity/queries/aktiviteter";

export const fetchAktiviteter = async (
  startDate: string,
  endDate: string,
): Promise<Aktiviteter[]> => {
  return sanityClient.fetch(AKTIVITETER_FOR_RANGE_PLUS_RECURRING_QUERY, {
    startDate,
    endDate,
  });
};
