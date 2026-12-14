import { motion } from "framer-motion";
import { useId } from "react";
import { cn, focusRing } from "../utils/cn";

export type SegmentedOption = { value: string; label: string; count?: number };

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: SegmentedOption[];
  /** What is being chosen, for screen readers. */
  label: string;
};

/** Pills where one is on; the highlight slides to it. Scrolls sideways when the screen is narrow. */
export function Segmented({ value, onChange, options, label }: Props) {
  const id = useId();
  return (
    <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
      <div role="group" aria-label={label} className="inline-flex gap-1 rounded-full bg-mel-inset p-1">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(o.value)} className={cn("relative whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors", focusRing, on ? "text-mel-accent dark:text-white" : "text-mel-muted hover:text-mel-ink")}>
              {on ? <motion.span layoutId={id} transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} className="absolute inset-0 rounded-full bg-mel-surface shadow-sm dark:bg-sea-500" /> : null}
              <span className="relative">
                {o.label}
                {o.count === undefined ? null : <span className="ml-1.5 font-normal opacity-60">{o.count}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
