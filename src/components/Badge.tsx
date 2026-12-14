import type { ReactNode } from "react";
import { cn } from "../utils/cn";

export type Tone = "green" | "solid" | "grey" | "red" | "amber";

const tones: Record<Tone, string> = {
  green: "bg-mel-soft text-mel-on-soft",
  solid: "bg-mel-accent text-mel-on-accent",
  grey: "bg-mel-inset text-mel-muted",
  red: "bg-mel-danger-soft text-mel-danger",
  amber: "bg-mel-warning-soft text-mel-warning",
};

/** A small capsule for a status or a count. */
export function Badge({ children, tone = "green" }: { children: ReactNode; tone?: Tone }) {
  return <span className={cn("inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

/** The category on an article or place. `onPhoto` is the frosted one used over pictures. */
export function Tag({ children, onPhoto = false }: { children: ReactNode; onPhoto?: boolean }) {
  return <span className={cn("inline-flex w-fit self-start rounded-full px-2.5 py-1 text-xs font-semibold", onPhoto ? "border border-white/20 bg-white/20 text-white backdrop-blur-md" : "bg-mel-soft text-mel-on-soft")}>{children}</span>;
}
