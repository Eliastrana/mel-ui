"use client";

import AnimatedModal from "@/components/ui/AnimatedModal";
import Button from "@/design-system/ui/Button";

type ConfirmActionModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
    title?: string;
    description?: string;

    confirmText?: string;
    cancelText?: string;

    // if true -> red button styling
    danger?: boolean;

    // disable while async action runs
    loading?: boolean;
};

export default function ConfirmActionModal({
                                               isOpen,
                                               onClose,
                                               onConfirm,
                                               title = "Er du sikker?",
                                               description = "Denne handlingen kan ikke angres.",
                                               confirmText = "Slett",
                                               cancelText = "Avbryt",
                                               danger = true,
                                               loading = false,
                                           }: ConfirmActionModalProps) {
    return (
        <AnimatedModal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            description={description}
            maxWidthClassName="max-w-sm"
            disableCloseWhile={loading}
        >
            <div className="flex justify-end gap-3 pt-1">
                <Button variant="secondary" onClick={onClose} disabled={loading}>
                    {cancelText}
                </Button>
                <Button
                    onClick={onConfirm}
                    disabled={loading}
                    className={danger ? "!bg-[#b3382c] !text-white hover:!bg-[#9a2f25]" : ""}
                >
                    {loading ? "Jobber..." : confirmText}
                </Button>
            </div>
        </AnimatedModal>
    );
}
