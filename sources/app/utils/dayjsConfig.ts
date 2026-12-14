// utils/dayjsConfig.ts
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import officialTimezone from "dayjs/plugin/timezone";
import timezone, { setDefaultTimezone } from "@/utils/dayjsTimezone";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/nb";

dayjs.extend(utc);
// The official plugin first (static dayjs.tz stays as it was), then ours on top for date.tz().
dayjs.extend(officialTimezone);
dayjs.extend(timezone);
dayjs.extend(relativeTime);
dayjs.locale("nb");
dayjs.tz.setDefault("Europe/Oslo");
setDefaultTimezone("Europe/Oslo");

export default dayjs;
