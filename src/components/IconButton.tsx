import type { ButtonHTMLAttributes } from "react";
import { cn, focusRing } from "../utils/cn";
import { Icon } from "./Icon";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: string;
  /** Read out by screen readers, shown as a tooltip. */
  label: string;
  /** `glass` floats over pictures and the page top. */
  look?: "surface" | "soft" | "glass";
};

export function IconButton({ icon, label, look = "surface", className, type = "button", ...rest }: Props) {
  const looks = {
    surface: "bg-mel-surface text-mel-ink ring-1 ring-mel-line shadow-card",
    soft: "bg-mel-soft text-mel-on-soft",
    glass: "bg-white/30 text-mel-ink shadow-float backdrop-blur-lg dark:bg-mel-surface dark:ring-1 dark:ring-white/10",
  };
  return (
    <button {...rest} type={type} aria-label={label} title={label} className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full transition active:scale-95 disabled:opacity-50", focusRing, looks[look], className)}>
      <Icon name={icon} className="text-[22px]" />
    </button>
  );
}
