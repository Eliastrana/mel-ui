import type { HTMLAttributes } from "react";
import { cardSurface, cn } from "../utils/cn";

/** The white (or deep green) surface everything sits on. */
export function Card({ className, padded = true, ...rest }: HTMLAttributes<HTMLDivElement> & { padded?: boolean }) {
  return <div {...rest} className={cn(cardSurface, padded && "p-5", className)} />;
}
