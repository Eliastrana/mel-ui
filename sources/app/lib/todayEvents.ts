import { useEffect, useState } from "react";
import dayjs from "@/utils/dayjsConfig";
import { fetchAktiviteter } from "@/utils/fetchAktiviteter";
import { isOver } from "@/components/calendar/Calendar";
import { expandRecurrences } from "@/utils/expandRecurrences";

/** How many of today's events (Oslo time) are still to come or going on. `null` until known or if it could not be fetched. */
export function useTodayEventCount() {
    const [count, setCount] = useState<number | null>(null);
    useEffect(() => {
        let live = true;
        const start = dayjs().tz("Europe/Oslo").startOf("day");
        const from = start.toISOString();
        const to = start.endOf("day").toISOString();
        fetchAktiviteter(from, to)
            .then((a) => live && setCount(expandRecurrences(a, from, to).filter((e) => !isOver(e)).length))
            .catch(() => {});
        return () => { live = false; };
    }, []);
    return count;
}
