import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn, focusRing } from "../utils/cn";
import { useLink } from "../utils/link";
import { Icon } from "./Icon";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "soft" | "plain" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Material Symbols name, shown before the text. */
  icon?: string;
  /** Shows a spinner and blocks presses. */
  busy?: boolean;
  /** Fill the width of the container. */
  block?: boolean;
  className?: string;
  children: ReactNode;
};

export type ButtonProps = Common &
  ((ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined }) | (AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }));

const variants: Record<ButtonVariant, string> = {
  primary: "bg-mel-accent text-mel-on-accent shadow-sm hover:bg-mel-accent-hover",
  soft: "bg-mel-soft text-mel-on-soft hover:brightness-95 dark:hover:brightness-125",
  plain: "text-mel-accent hover:bg-mel-soft",
  danger: "bg-mel-danger text-mel-on-danger shadow-sm hover:brightness-90",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 gap-1.5 px-4 text-sm",
  md: "h-11 gap-2 px-5 text-sm",
  lg: "h-[50px] gap-2 px-6 text-base",
};

/** The capsule button of the app. With `href` it is a link that looks the same. */
export function Button({ variant = "primary", size = "md", icon, busy = false, block = false, className, children, ...rest }: ButtonProps) {
  const Link = useLink();
  const classes = cn("inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-semibold transition active:scale-[0.97]", focusRing, variants[variant], sizes[size], block && "w-full", className);
  const content = (
    <>
      {busy ? <Spinner /> : icon ? <Icon name={icon} className="text-[20px]" /> : null}
      {children}
    </>
  );

  if (rest.href !== undefined) {
    const { href, ...anchor } = rest as AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };
    return (
      <Link {...anchor} href={href} className={classes}>
        {content}
      </Link>
    );
  }
  const { disabled, type = "button", ...button } = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button {...button} type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={cn(classes, "disabled:pointer-events-none disabled:opacity-50")}>
      {content}
    </button>
  );
}
