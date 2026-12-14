import { cn } from "../utils/cn";
import { Badge } from "./Badge";
import { Icon } from "./Icon";

export type DepartureProps = { time: string; from: string; to: string; inMinutes?: number; cancelled?: boolean; note?: string };

/** One ferry departure. Meant to sit in a Group or a Card. */
export function Departure({ time, from, to, inMinutes, cancelled, note }: DepartureProps) {
  return (
    <div className="flex min-h-[56px] items-center gap-4 px-4 py-2.5">
      <span className={cn("font-display text-2xl font-bold tabular-nums", cancelled && "line-through opacity-50")}>{time}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-sm font-semibold">
          {from}
          <Icon name="arrow_forward" className="text-[14px] text-mel-muted" />
          {to}
        </span>
        {note ? <span className="block text-xs text-mel-muted">{note}</span> : null}
      </span>
      {cancelled ? <Badge tone="red">Innstilt</Badge> : inMinutes !== undefined ? <Badge tone="green">om {inMinutes} min</Badge> : null}
    </div>
  );
}
