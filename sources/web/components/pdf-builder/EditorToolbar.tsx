"use client";

import { useEffect, useState, type ReactNode } from "react";

const TEXT_COLORS = [
  { value: "#111111", label: "Svart" },
  { value: "#ffffff", label: "Hvit" },
  { value: "#b42318", label: "Rød" },
  { value: "#1d4f91", label: "Blå" },
  { value: "#2e6b3a", label: "Grønn" },
];

const BLOCK_STYLES = [
  { tag: "h1", label: "Tittel" },
  { tag: "h2", label: "Overskrift" },
  { tag: "h3", label: "Ingress" },
  { tag: "p", label: "Tekst" },
  { tag: "blockquote", label: "Boks" },
];

const TOGGLES = [
  "bold",
  "italic",
  "underline",
  "strikeThrough",
  "insertUnorderedList",
  "insertOrderedList",
  "justifyLeft",
  "justifyCenter",
  "justifyRight",
] as const;

/** size is the level (1–7) of the marked text, or null when nothing is marked. */
type Format = { block: string; active: Set<string>; size: number | null };

const NORMAL_SIZE = 3;

/** The size already given to the marked text. */
function markedSize(): number | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  const start =
    range.startContainer instanceof Element
      ? range.startContainer
      : range.startContainer.parentElement;
  if (!start?.closest(".pdf-doc[contenteditable]")) return null;

  const marked =
    start.closest("font[size]") ??
    Array.from(
      start.closest(".pdf-doc")!.querySelectorAll("font[size]"),
    ).find((font) => range.intersectsNode(font));
  return Number(marked?.getAttribute("size") ?? NORMAL_SIZE);
}

/** Follows the cursor so the toolbar shows what applies where it is. */
function useCurrentFormat(): Format {
  const [format, setFormat] = useState<Format>({
    block: "",
    active: new Set(),
    size: null,
  });

  useEffect(() => {
    const read = () => {
      const node = window.getSelection()?.anchorNode;
      const element = node instanceof Element ? node : node?.parentElement;
      if (!element?.closest(".pdf-doc[contenteditable]")) return;

      const block = element.closest("h1, h2, h3, blockquote, li, p, div");
      const quote = element.closest("blockquote");
      setFormat({
        size: markedSize(),
        block: quote ? "blockquote" : (block?.tagName.toLowerCase() ?? "p"),
        active: new Set(
          TOGGLES.filter((command) =>
            window.document.queryCommandState(command),
          ),
        ),
      });
    };

    window.document.addEventListener("selectionchange", read);
    window.document.addEventListener("input", read);
    return () => {
      window.document.removeEventListener("selectionchange", read);
      window.document.removeEventListener("input", read);
    };
  }, []);

  return format;
}

function run(command: string, value?: string) {
  window.document.execCommand(command, false, value);
  window.document.dispatchEvent(new Event("selectionchange"));
}

function ToolButton({
  label,
  onPress,
  active = false,
  disabled = false,
  children,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Keeps the text selected while the button is pressed.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPress}
      className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-35 ${
        active
          ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
          : "text-neutral-900 hover:bg-neutral-100 dark:text-neutral-100 dark:hover:bg-neutral-800"
      }`}
    >
      {children}
    </button>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

function Divider() {
  return <span className="mx-1 h-6 w-px bg-neutral-200 dark:bg-neutral-700" />;
}

export default function EditorToolbar({
  field,
  textScale,
  atLimit,
  onTextScale,
}: {
  field: "body" | "footer";
  textScale: number;
  atLimit: boolean;
  onTextScale: (scale: number) => void;
}) {
  const { block, active, size } = useCurrentFormat();
  const marked = size !== null;
  const inFooter = field === "footer";

  const setBlock = (tag: string) => {
    // A heading inside a list item breaks the list, so leave the list first.
    if (window.document.queryCommandState("insertUnorderedList")) {
      run("insertUnorderedList");
    }
    if (window.document.queryCommandState("insertOrderedList")) {
      run("insertOrderedList");
    }
    run("formatBlock", tag);
  };

  // With text marked, only that text changes. Otherwise the whole page does.
  const step = (change: 1 | -1) => {
    if (size !== null) {
      run("styleWithCSS", "false");
      run("fontSize", String(Math.min(7, Math.max(1, size + change))));
      return;
    }
    const next = Math.round((textScale + change * 0.1) * 10) / 10;
    onTextScale(Math.min(2, Math.max(0.5, next)));
  };

  return (
    <div
      role="toolbar"
      aria-label="Tekstverktøy"
      className="flex items-center gap-0.5 overflow-x-auto [&>*]:shrink-0 sm:flex-wrap sm:justify-center rounded-2xl border border-neutral-200 bg-white p-1.5 dark:border-neutral-800 dark:bg-neutral-950"
    >
      <ToolButton label="Angre" onPress={() => run("undo")}>
        <Icon d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
      </ToolButton>
      <ToolButton label="Gjør om" onPress={() => run("redo")}>
        <Icon d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />
      </ToolButton>
      <Divider />

      {BLOCK_STYLES.map((style) => (
        <ToolButton
          key={style.tag}
          label={style.label}
          active={!inFooter && (block === style.tag || (style.tag === "p" && block === "div"))}
          disabled={inFooter}
          onPress={() => setBlock(style.tag)}
        >
          {style.label}
        </ToolButton>
      ))}
      <Divider />

      <ToolButton label="Fet" active={active.has("bold")} onPress={() => run("bold")}>
        <span className="font-bold">F</span>
      </ToolButton>
      <ToolButton label="Kursiv" active={active.has("italic")} onPress={() => run("italic")}>
        <span className="font-serif italic">K</span>
      </ToolButton>
      <ToolButton label="Understrek" active={active.has("underline")} onPress={() => run("underline")}>
        <span className="underline">U</span>
      </ToolButton>
      <ToolButton label="Gjennomstrek" active={active.has("strikeThrough")} onPress={() => run("strikeThrough")}>
        <span className="line-through">S</span>
      </ToolButton>
      <Divider />

      <ToolButton
        label="Punktliste"
        active={active.has("insertUnorderedList")}
        disabled={inFooter}
        onPress={() => run("insertUnorderedList")}
      >
        <Icon d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
      </ToolButton>
      <ToolButton
        label="Nummerert liste"
        active={active.has("insertOrderedList")}
        disabled={inFooter}
        onPress={() => run("insertOrderedList")}
      >
        <Icon d="M10 6h10M10 12h10M10 18h10M4 5l1-1v4M4 16h2l-2 4h2" />
      </ToolButton>
      <Divider />

      <ToolButton label="Venstrestill" active={active.has("justifyLeft")} onPress={() => run("justifyLeft")}>
        <Icon d="M4 6h16M4 12h10M4 18h14" />
      </ToolButton>
      <ToolButton label="Midtstill" active={active.has("justifyCenter")} onPress={() => run("justifyCenter")}>
        <Icon d="M4 6h16M7 12h10M5 18h14" />
      </ToolButton>
      <ToolButton label="Høyrestill" active={active.has("justifyRight")} onPress={() => run("justifyRight")}>
        <Icon d="M4 6h16M10 12h10M6 18h14" />
      </ToolButton>
      <Divider />

      {TEXT_COLORS.map((color) => (
        <ToolButton
          key={color.value}
          label={`Tekstfarge: ${color.label}`}
          onPress={() => run("foreColor", color.value)}
        >
          <span
            className="block h-4 w-4 rounded-full border border-neutral-400"
            style={{ backgroundColor: color.value }}
          />
        </ToolButton>
      ))}
      <ToolButton label="Fjern formatering" onPress={() => run("removeFormat")}>
        <Icon d="M6 5h13M12 5 9 19M4 20 20 4" />
      </ToolButton>
      <Divider />

      <div className="flex items-center">
        <ToolButton
          label={marked ? "Mindre markert tekst" : "Mindre tekst på hele siden"}
          disabled={size !== null ? size <= 1 : textScale <= 0.5}
          onPress={() => step(-1)}
        >
          A−
        </ToolButton>
        <span
          className="w-14 text-center text-xs tabular-nums text-neutral-600 dark:text-neutral-400"
          title="Marker tekst for å endre størrelsen på bare den"
        >
          {marked ? "Markert" : `${Math.round(textScale * 100)} %`}
        </span>
        <ToolButton
          label={marked ? "Større markert tekst" : "Større tekst på hele siden"}
          disabled={size !== null ? size >= 7 : atLimit || textScale >= 2}
          onPress={() => step(1)}
        >
          A+
        </ToolButton>
      </div>
    </div>
  );
}
