import { cn } from "../utils/cn";

/** A Material Symbols icon by name. Decorative unless given a label. Set the size with a text-[..px] class. */
export function Icon({ name, label, className }: { name: string; label?: string; className?: string }) {
  return (
    <span role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cn("material-symbols-outlined inline-block shrink-0 select-none !leading-none", className)}>
      {name}
    </span>
  );
}
