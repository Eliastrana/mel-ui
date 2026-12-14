import { useState, type ReactNode } from "react";

/** For dialogs and sheets: a button that opens them, so the page is usable while they are closed. */
export function Opener({ label = "Åpne", children }: { label?: string; children: (open: boolean, close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} style={{ borderRadius: 999, padding: "12px 22px", background: "#0E6B63", color: "#fff", fontWeight: 600, alignSelf: "flex-start" }}>
        {label}
      </button>
      {children(open, () => setOpen(false))}
    </>
  );
}

/** Gives a story its own piece of state. */
export function State<T>({ initial, children }: { initial: T; children: (value: T, set: (v: T) => void) => ReactNode }) {
  const [value, set] = useState<T>(initial);
  return <>{children(value, set)}</>;
}

export const nothing = () => {};
export const saved = async () => new Promise((r) => setTimeout(r, 600));
