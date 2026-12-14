// utils/fetchAktiviteter.ts
import type { Aktiviteter } from "@/types/aktiviteter";
import {AKTIVITETER_FOR_RANGE_PLUS_RECURRING_QUERY} from "@/lib/queries/aktiviteter";
import sanityClient from "@/lib/sanity";

export async function fetchAktiviteter(
    startDate: string,
    endDate: string,
): Promise<Aktiviteter[]> {
    return sanityClient.fetch(AKTIVITETER_FOR_RANGE_PLUS_RECURRING_QUERY, {
        startDate,
        endDate,
    });
}
