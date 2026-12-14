import { cn, focusRing } from "../utils/cn";
import { useLink } from "../utils/link";
import { Badge } from "./Badge";
import { Icon } from "./Icon";

export type EventRowProps = {
  title: string;
  href: string;
  /** Day of the month and short month, e.g. 18 and "des". */
  day: number;
  month: string;
  time?: string;
  place?: string;
  going?: boolean;
};

/** An event in a list: the date in a soft square, then what and where. */
export function EventRow({ title, href, day, month, time, place, going }: EventRowProps) {
  const Link = useLink();
  return (
    <Link href={href} className={cn("flex items-center gap-3 rounded-[20px] bg-mel-surface p-3.5 transition hover:bg-mel-inset", focusRing)}>
      <span className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-mel-soft text-mel-on-soft">
        <span className="font-display text-2xl font-bold leading-none">{day}</span>
        <span className="text-xs font-semibold">{month}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-semibold">{title}</span>
        <span className="block truncate text-sm text-mel-muted">{[time, place].filter(Boolean).join(" · ")}</span>
      </span>
      {going ? <Badge tone="solid">Påmeldt</Badge> : null}
      <Icon name="chevron_right" className="text-[20px] text-mel-muted" />
    </Link>
  );
}
