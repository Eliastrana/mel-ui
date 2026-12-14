import { cn, focusRing } from "../utils/cn";
import { Button } from "./Button";
import { Icon } from "./Icon";

export type QueueLevel = "none" | "low" | "some" | "full";

const levels: Record<QueueLevel, { label: string; bars: number; text: string; bg: string; fill: string }> = {
  none: { label: "Null kø", bars: 0, text: "text-mel-success", bg: "bg-mel-success-soft", fill: "bg-mel-success" },
  low: { label: "Lite kø", bars: 1, text: "text-mel-success", bg: "bg-mel-success-soft", fill: "bg-mel-success" },
  some: { label: "Noe kø", bars: 2, text: "text-mel-warning", bg: "bg-mel-warning-soft", fill: "bg-mel-warning" },
  full: { label: "Mye kø", bars: 3, text: "text-mel-danger", bg: "bg-mel-danger-soft", fill: "bg-mel-danger" },
};

type Props = {
  /** Without a measurement it is a plain "Se live" button. */
  level?: QueueLevel | null;
  from?: string;
  to?: string;
  time?: string;
  onClick: () => void;
};

/** The queue at the ferry quay, and the way into the camera there. */
export function QueueBadge({ level, from = "Ørnes", to = "Meløya", time, onClick }: Props) {
  if (!level) {
    return (
      <Button variant="soft" size="lg" icon="videocam" onClick={onClick}>
        Se live
      </Button>
    );
  }
  const l = levels[level];
  return (
    <button type="button" onClick={onClick} aria-label={`${l.label} ved ${from} kai mot ${to}${time ? `, kl. ${time}` : ""}. Se live`} className={cn("flex w-full items-center gap-3.5 rounded-[20px] p-3.5 text-left transition active:scale-[0.99]", focusRing, l.bg)}>
      <span aria-hidden className="flex h-[23px] items-end gap-[3px]">
        {[1, 2, 3].map((i) => (
          <span key={i} style={{ height: 8 + i * 5 }} className={cn("w-[7px] rounded-sm", i <= l.bars ? l.fill : "bg-black/10 dark:bg-white/15")} />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-lg font-extrabold tracking-tight", l.text)}>{l.label}</span>
        <span className="flex items-center gap-1 text-xs text-mel-muted">
          {from}
          <Icon name="arrow_forward" className="text-[13px]" />
          <span className="truncate">
            {to}
            {time ? ` · ${time}` : ""}
          </span>
        </span>
      </span>
      <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-mel-surface", l.fill)}>
        <Icon name="videocam" className="text-[16px]" />
        Se live
      </span>
    </button>
  );
}
