import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "../utils/cn";
import { Button } from "./Button";
import { IconButton } from "./IconButton";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** Keeps the dialog up, e.g. while saving. */
  locked?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
};

/**
 * A dialog that rises from the bottom on phones and sits in the middle on larger screens. Built on <dialog>, so focus
 * stays inside it and Escape closes it.
 */
export function Modal({ open, onClose, title, description, locked, children, footer, className }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !locked) onClose();
      }}
      className={cn("m-0 mt-auto w-full max-w-full bg-transparent p-0 text-mel-ink backdrop:bg-sea-950/45 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-md", className)}
    >
      <div className="rounded-t-2xl bg-mel-surface p-6 font-sans shadow-float sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2 id={id} className="font-display text-2xl font-bold">
            {title}
          </h2>
          <IconButton icon="close" label="Lukk" look="soft" onClick={onClose} disabled={locked} className="-mr-2 -mt-2" />
        </div>
        {description ? <div className="mt-2 text-sm text-mel-muted">{description}</div> : null}
        {children ? <div className="mt-4">{children}</div> : null}
        {footer ? <div className="mt-6 flex flex-wrap justify-end gap-3">{footer}</div> : null}
      </div>
    </dialog>
  );
}

type ConfirmProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  description?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  busy?: boolean;
};

export function ConfirmDialog({ open, onClose, onConfirm, title = "Er du sikker?", description = "Denne handlingen kan ikke angres.", confirmText = "Slett", cancelText = "Avbryt", danger = true, busy }: ConfirmProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      locked={busy}
      footer={
        <>
          <Button variant="soft" onClick={onClose} disabled={busy}>
            {cancelText}
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} busy={busy}>
            {confirmText}
          </Button>
        </>
      }
    />
  );
}
