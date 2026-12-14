"use client";

import { ReactNode, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";

type AnimatedModalProps = {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    description?: string;
    children: ReactNode;
    maxWidthClassName?: string; // e.g. "max-w-xl"
    disableCloseWhile?: boolean; // e.g. submitting
    /** Stacking order; raise it for a modal opened from inside another one. */
    zIndexClassName?: string;
};

/** The close button used by every modal: round, with a soft green circle on hover. */
export function ModalCloseButton({ onClick, className = "" }: { onClick: () => void; className?: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label="Lukk"
            className={[
                "inline-grid h-10 w-10 shrink-0 place-items-center rounded-full",
                "text-[#5e726e] transition-colors hover:bg-[#d9ece4] hover:text-[#0e6b63]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e6b63]",
                "dark:text-neutral-400 dark:hover:bg-[#153a37] dark:hover:text-[#7cc4b6]",
                className,
            ].join(" ")}
        >
            <span className="material-symbols-outlined text-[22px] leading-none">close</span>
        </button>
    );
}

/** One look for every dialog on the site (the app's sheets): rounded panel, bold title, round close button. */
export default function AnimatedModal({
                                          isOpen,
                                          onClose,
                                          title,
                                          description,
                                          children,
                                          maxWidthClassName = "max-w-xl",
                                          disableCloseWhile = false,
                                          zIndexClassName = "z-50",
                                      }: AnimatedModalProps) {
    // ESC to close
    useEffect(() => {
        if (!isOpen) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !disableCloseWhile) onClose();
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, onClose, disableCloseWhile]);

    // The page behind does not scroll while a dialog is open.
    useEffect(() => {
        if (!isOpen) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = prev;
        };
    }, [isOpen]);

    const requestClose = () => {
        if (disableCloseWhile) return;
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className={`fixed inset-0 flex items-center justify-center px-4 ${zIndexClassName}`}
                    initial={{opacity: 0}}
                    animate={{opacity: 1}}
                    exit={{opacity: 0}}
                >
                    {/* Backdrop */}
                    <motion.button
                        type="button"
                        aria-label="Lukk"
                        tabIndex={-1}
                        onClick={requestClose}
                        className="absolute inset-0 cursor-default bg-[#0b2b29]/55 backdrop-blur-[2px]"
                        initial={{opacity: 0}}
                        animate={{opacity: 1}}
                        exit={{opacity: 0}}
                    />

                    {/* Panel */}
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-label={title}
                        className={[
                            "relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-3xl",
                            "bg-white text-neutral-900 shadow-2xl dark:bg-[#0f2f2d] dark:text-white",
                            maxWidthClassName,
                        ].join(" ")}
                        initial={{opacity: 0, scale: 0.96, y: 8}}
                        animate={{opacity: 1, scale: 1, y: 0}}
                        exit={{opacity: 0, scale: 0.96, y: 8}}
                        transition={{duration: 0.2, ease: "easeOut"}}
                    >
                        {title || description ? (
                            <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-5">
                                <div className="min-w-0 pt-1">
                                    {title && (
                                        <h2 className="text-2xl leading-tight">{title}</h2>
                                    )}
                                    {description && (
                                        <p className="mt-1 text-sm text-[#5e726e] dark:text-neutral-400">
                                            {description}
                                        </p>
                                    )}
                                </div>
                                <ModalCloseButton onClick={requestClose} className="-mr-2" />
                            </div>
                        ) : (
                            <ModalCloseButton onClick={requestClose} className="absolute right-3 top-3 z-10 bg-white/80 backdrop-blur dark:bg-[#0f2f2d]/80" />
                        )}

                        {/* Scroll content */}
                        <div className="flex-1 overflow-y-auto px-6 pb-6 pt-3">
                            {children}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
