// utils/dayjsTimezone.ts
//
// A drop-in replacement for `dayjs/plugin/timezone`, which gives wrong times on Hermes (the JS engine of the app):
//  - `.tz()` parses `toLocaleString()` output with `new Date(...)`, which Hermes can't read, so nothing was converted
//    and calendar times showed in UTC (an hour early in winter, two in summer);
//  - `timeZoneName` comes back from Hermes as "GMT+1" with a stray extra `minute` part that overwrites the real minute.
// This version never parses a locale string and never asks for the zone name: it reads the wall-clock fields of the
// instant in the target zone and derives the offset from them.
//
// It only replaces the instance methods (`date.tz(zone)`, `startOf` for such a date). The static `dayjs.tz(text, zone)`
// is left to the official plugin, which must be extended first (see dayjsConfig.ts), so code that relies on it (the
// ferry and bus times in lib/entur.ts) behaves exactly as before.
import type { PluginFunc } from "dayjs";
// Types only: brings in dayjs' typings for `.tz()` / `dayjs.tz()`; the runtime code is the plugin below.
import type {} from "dayjs/plugin/timezone";

const MS_PER_MIN = 60 * 1000;
const cache: Record<string, Intl.DateTimeFormat> = {};

const formatter = (timeZone: string) =>
    (cache[timeZone] ??= new Intl.DateTimeFormat("en-US", {
        hour12: false,
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    }));

/** Minutes the zone is ahead of UTC at this instant (Oslo: 60 in winter, 120 in summer). */
export function zoneOffsetMinutes(timestamp: number, timeZone: string): number {
    const f: Record<string, number> = {};
    for (const p of formatter(timeZone).formatToParts(new Date(timestamp))) {
        if (p.type !== "literal") f[p.type] = parseInt(p.value, 10);
    }
    const hour = f.hour === 24 ? 0 : f.hour;
    const asUtc = Date.UTC(f.year, f.month - 1, f.day, hour, f.minute, f.second);
    return (asUtc - (timestamp - (timestamp % 1000))) / MS_PER_MIN;
}

let defaultTimezone: string | undefined;
/** The zone `date.tz()` uses when called without one. */
export const setDefaultTimezone = (timezone?: string) => {
    defaultTimezone = timezone;
};

const plugin: PluginFunc = (_option, Dayjs, d) => {
    const proto = Dayjs.prototype as any;

    proto.tz = function (timezone: string | undefined = defaultTimezone, keepLocalTime?: boolean) {
        if (!timezone) return this;
        const oldOffset = this.utcOffset();
        const offset = zoneOffsetMinutes(this.valueOf(), timezone);
        let ins;
        if (!offset) {
            ins = this.utcOffset(0, keepLocalTime);
        } else {
            ins = this.utcOffset(offset);
            if (keepLocalTime) ins = ins.add(oldOffset - ins.utcOffset(), "minute");
        }
        ins.$x.$timezone = timezone;
        return ins;
    };

    proto.offsetName = function (type?: "short" | "long") {
        const zone = this.$x.$timezone || (d as any).tz.guess();
        const part = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: type || "short" })
            .formatToParts(this.toDate())
            .find((m) => m.type === "timeZoneName");
        return part && part.value;
    };

    const oldStartOf = proto.startOf;
    proto.startOf = function (units: any, startOf?: boolean) {
        if (!this.$x || !this.$x.$timezone) return oldStartOf.call(this, units, startOf);
        const withoutTz = d(this.format("YYYY-MM-DD HH:mm:ss:SSS"), { locale: this.$L });
        return (oldStartOf.call(withoutTz, units, startOf) as any).tz(this.$x.$timezone, true);
    };
};

export default plugin;
