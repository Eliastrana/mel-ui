"use client";

import * as React from "react";
import Link from "next/link";

type ButtonVariant = "primary" | "secondary" | "tertiary";
type ButtonSize = "sm" | "md" | "lg";

type CommonProps = {
    variant?: ButtonVariant;
    size?: ButtonSize;
    className?: string;
    children: React.ReactNode;
};

type ButtonAsButtonProps = CommonProps &
    React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: never;
};

type ButtonAsLinkProps = CommonProps &
    Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
    href: string;
};

export type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps;

const base =
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e6b63] " +
    "focus-visible:ring-offset-2 ring-offset-white dark:ring-offset-[#0f2f2d] " +
    "disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] active:shadow-sm ";

const variants: Record<ButtonVariant, string> = {
    // The app's capsule buttons: sea-green primary, light-green "soft" secondary.
    primary:
        "bg-[#0e6b63] text-white " +
        "hover:bg-[#0b5a53] active:bg-[#094a44] " +
        "dark:bg-[#4a9c8e] dark:text-[#091e1d] dark:hover:bg-[#5aaa9c] dark:active:bg-[#3f8a7d]",

    secondary:
        "bg-[#d9ece4] text-[#0e6b63] hover:bg-[#cbe4da] active:bg-[#bddbcf] " +
        "dark:bg-[#153a37] dark:text-[#7cc4b6] dark:hover:bg-[#1b4642] dark:active:bg-[#215450]",
    tertiary:
        "bg-transparent text-[#0e6b63] hover:bg-[#d9ece4] active:bg-[#cbe4da] " +
        "dark:text-[#7cc4b6] dark:hover:bg-[#153a37] dark:active:bg-[#1b4642]",
};

const sizes: Record<ButtonSize, string> = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-5 py-3 text-base",
    lg: "px-5 py-2.5 text-base",
};

function cn(...classes: Array<string | undefined | false | null>) {
    return classes.filter(Boolean).join(" ");
}

export default function Button(props: ButtonProps) {
    const { variant = "primary", size = "md", className, children, ...rest } = props;

    const classes = cn(base, variants[variant], sizes[size], className);

    // LINK variant (internal / external)
    if ("href" in props) {
        const { href, ...anchorProps } = rest as ButtonAsLinkProps;

        const isExternal = /^https?:\/\//.test(href);

        if (isExternal) {
            return (
                <a
                    href={href}
                    className={classes}
                    target={anchorProps.target ?? "_blank"}
                    rel={anchorProps.rel ?? "noopener noreferrer"}
                    {...anchorProps}
                >
                    {children}
                </a>
            );
        }

        return (
            <Link href={href} className={classes} {...(anchorProps as any)}>
                {children}
            </Link>
        );
    }

    // BUTTON variant
    const buttonProps = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
    return (
        <button type={buttonProps.type ?? "button"} className={classes} {...buttonProps}>
            {children}
        </button>
    );
}
