import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn, focusRing } from "../utils/cn";

/** A selectable capsule, for category filters. */
export function Chip({ selected = false, className, children, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; children: ReactNode }) {
  return (
    <button {...rest} type={type} aria-pressed={selected} className={cn("h-[38px] shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition active:scale-95", focusRing, selected ? "border-mel-accent bg-mel-accent text-mel-on-accent" : "border-mel-line bg-mel-surface text-mel-ink hover:bg-mel-inset", className)}>
      {children}
    </button>
  );
}
