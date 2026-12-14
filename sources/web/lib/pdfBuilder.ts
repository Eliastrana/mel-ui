export type PdfImagePlacement = "top" | "background" | "centered";

export type PdfImageSize = "small" | "medium" | "large";

/** A picture placed by hand, in page pixels. */
export type PdfPhotoRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PdfBuilderPalette = {
  id: string;
  name: string;
  pageBackground: string;
  panelBackground: string;
  accent: string;
  accentSoft: string;
  text: string;
  muted: string;
};

export type PdfBuilderAppearance = {
  paletteId: string;
  backgroundImageUrl: string | null;
  imagePlacement: PdfImagePlacement;
  imageSize: PdfImageSize;
  logoImageUrl: string | null;
  showLogo: boolean;
  /** Set once the picture has been moved or resized; overrides the placement. */
  photo: PdfPhotoRect | null;
  /** Which part of a background picture is shown, in percent. */
  focus: { x: number; y: number };
};

export type PdfBuilderDocument = {
  /** Formatted text shown on the page. Always passed through sanitizeHtml. */
  html: string;
  footerHtml: string;
  /** Normal text size in page pixels; set by the template. */
  baseSize: number;
  /** 1 = the normal size. Text is always made smaller if it does not fit. */
  textScale: number;
  appearance: PdfBuilderAppearance;
};

export type PdfBuilderTemplate = {
  id: string;
  name: string;
  description: string;
  document: PdfBuilderDocument;
  isCustom?: boolean;
};

export const pdfBuilderPalettes: PdfBuilderPalette[] = [
  {
    id: "meloya",
    name: "Meløya",
    pageBackground: "#f5f6f2",
    panelBackground: "#ffffff",
    accent: "#0e6b63",
    accentSoft: "#d9ece4",
    text: "#0f2f2d",
    muted: "#5e726e",
  },
  {
    id: "sea",
    name: "Hav",
    pageBackground: "#eef4f3",
    panelBackground: "#ffffff",
    accent: "#254f58",
    accentSoft: "#d7e5e2",
    text: "#162224",
    muted: "#587177",
  },
  {
    id: "forest",
    name: "Skog",
    pageBackground: "#edf2ea",
    panelBackground: "#ffffff",
    accent: "#39523a",
    accentSoft: "#d9e5d5",
    text: "#182118",
    muted: "#5f6f60",
  },
  {
    id: "black",
    name: "Svart",
    pageBackground: "#f4f4f4",
    panelBackground: "#ffffff",
    accent: "#111111",
    accentSoft: "#ececec",
    text: "#111111",
    muted: "#5c5c5c",
  },
];

export function getPalette(paletteId: string): PdfBuilderPalette {
  return (
    pdfBuilderPalettes.find((palette) => palette.id === paletteId) ??
    pdfBuilderPalettes[0]
  );
}

export const defaultAppearance: PdfBuilderAppearance = {
  paletteId: "meloya",
  backgroundImageUrl: null,
  imagePlacement: "top",
  imageSize: "medium",
  logoImageUrl: null,
  showLogo: true,
  photo: null,
  focus: { x: 50, y: 50 },
};

function template(
  id: string,
  name: string,
  description: string,
  baseSize: number,
  html: string,
  footerHtml: string,
  appearance: Partial<PdfBuilderAppearance> = {},
): PdfBuilderTemplate {
  return {
    id,
    name,
    description,
    document: {
      html,
      footerHtml,
      baseSize,
      textScale: 1,
      appearance: { ...defaultAppearance, ...appearance },
    },
  };
}

export const pdfBuilderTemplates: PdfBuilderTemplate[] = [
  template(
    "poster",
    "Plakat",
    "Stor tittel og korte budskap",
    26,
    '<h1 style="text-align: center;">Sommerarrangement</h1>' +
      '<h3 style="text-align: center;">Lørdag 12. juli kl. 18.00 | Meløy samfunnshus</h3>' +
      '<p style="text-align: center;">Skriv to–tre linjer om hva folk blir invitert til.</p>' +
      "<blockquote>Billetter, alder, parkering og kontaktinfo.</blockquote>",
    "",
  ),
  template(
    "instruction",
    "Instruksjon",
    "Steg for steg",
    18,
    "<h1>Instruksjon</h1>" +
      "<h3>Kort om hva dette hjelper deg med.</h3>" +
      "<h2>Før du starter</h2>" +
      "<p>Hva du trenger klart før du begynner.</p>" +
      "<h2>Slik gjør du</h2>" +
      "<ol><li>Første steg</li><li>Andre steg</li><li>Tredje steg</li></ol>",
    "<p>Sist oppdatert: dd.mm.åååå</p>",
  ),
  template(
    "info-sheet",
    "Infoskriv",
    "Praktisk informasjon til medlemmer og foresatte",
    18,
    "<h1>Informasjon</h1>" +
      "<h3>Kort om hva dette skrivet gjelder.</h3>" +
      "<h2>Bakgrunn</h2>" +
      "<p>Hva gjelder dette, og hvorfor får mottakeren informasjonen nå?</p>" +
      "<h2>Viktig å huske</h2>" +
      "<ul><li>Tidspunkt</li><li>Frister</li><li>Kontaktpunkt</li></ul>",
    "<p>Kontakt: navn, telefon og e-post</p>",
  ),
  template(
    "program",
    "Program",
    "Poster med klokkeslett",
    20,
    '<h1 style="text-align: center;">Dagsprogram</h1>' +
      '<h3 style="text-align: center;">Fredag 14. juni</h3>' +
      "<h2>12.00 | Oppmøte</h2>" +
      "<p>Kort om hva som skjer ved oppmøte.</p>" +
      "<h2>13.00 | Felles aktivitet</h2>" +
      "<p>Hva deltakerne kan vente seg, og hvor det skjer.</p>",
    "<p>Endringer kan forekomme</p>",
  ),
  template("blank", "Tomt ark", "Start helt fra bunnen", 20, "", ""),
];

const ALLOWED_TAGS = new Set([
  "P",
  "DIV",
  "BR",
  "H1",
  "H2",
  "H3",
  "BLOCKQUOTE",
  "UL",
  "OL",
  "LI",
  "B",
  "STRONG",
  "I",
  "EM",
  "U",
  "S",
  "STRIKE",
  "SPAN",
  "FONT",
]);
const DROPPED_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "TEMPLATE",
  "SVG",
  "MATH",
]);
const SAFE_COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i;

/**
 * Keeps only the formatting the editor can produce. Drafts live in
 * localStorage, so the stored HTML is cleaned before it reaches the page.
 * Browser only.
 */
export function sanitizeHtml(value: unknown): string {
  if (typeof value !== "string" || !value) return "";
  const parsed = new DOMParser().parseFromString(value, "text/html");

  const clean = (parent: Element) => {
    for (const child of Array.from(parent.children)) {
      const tag = child.tagName.toUpperCase();
      if (DROPPED_TAGS.has(tag)) {
        child.remove();
        continue;
      }
      clean(child);
      if (!ALLOWED_TAGS.has(tag)) {
        child.replaceWith(...Array.from(child.childNodes));
        continue;
      }

      const { textAlign, color } = (child as HTMLElement).style;
      const fontColor = tag === "FONT" ? child.getAttribute("color") : null;
      const fontSize = tag === "FONT" ? child.getAttribute("size") : null;
      for (const attribute of Array.from(child.attributes)) {
        child.removeAttribute(attribute.name);
      }
      const style = (child as HTMLElement).style;
      if (["left", "center", "right"].includes(textAlign))
        style.textAlign = textAlign;
      if (color && SAFE_COLOR.test(color)) style.color = color;
      if (fontColor && SAFE_COLOR.test(fontColor)) {
        child.setAttribute("color", fontColor);
      }
      if (fontSize && /^[1-7]$/.test(fontSize)) {
        child.setAttribute("size", fontSize);
      }
    }
  };

  clean(parsed.body);
  return parsed.body.innerHTML;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function paragraph(tag: string, text: string, align: unknown): string {
  const style = align === "center" ? ' style="text-align: center;"' : "";
  return `<${tag}${style}>${escapeHtml(text).replace(/\n/g, "<br>")}</${tag}>`;
}

function normalizePhoto(value: unknown): PdfPhotoRect | null {
  const raw = asRecord(value);
  if (!raw) return null;
  const { x, y, width, height } = raw as Record<string, number>;
  if (![x, y, width, height].every(Number.isFinite)) return null;
  return width > 0 && height > 0 ? { x, y, width, height } : null;
}

function percent(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(100, Math.max(0, value))
    : 50;
}

export function normalizeAppearance(value: unknown): PdfBuilderAppearance {
  const raw = asRecord(value) ?? {};
  return {
    paletteId: getPalette(asString(raw.paletteId)).id,
    backgroundImageUrl: asString(raw.backgroundImageUrl) || null,
    imagePlacement:
      raw.imagePlacement === "background" || raw.imagePlacement === "centered"
        ? raw.imagePlacement
        : "top",
    imageSize:
      raw.imageSize === "small" || raw.imageSize === "large"
        ? raw.imageSize
        : "medium",
    logoImageUrl: asString(raw.logoImageUrl) || null,
    showLogo: raw.showLogo !== false,
    photo: normalizePhoto(raw.photo),
    focus: {
      x: percent(asRecord(raw.focus)?.x),
      y: percent(asRecord(raw.focus)?.y),
    },
  };
}

export function normalizeDocument(value: unknown): PdfBuilderDocument | null {
  const raw = asRecord(value);
  if (!raw || typeof raw.html !== "string") return null;

  const scale = typeof raw.textScale === "number" ? raw.textScale : 1;
  // The poster template used to add this footer by itself.
  const footerHtml = sanitizeHtml(raw.footerHtml);
  return {
    html: sanitizeHtml(raw.html),
    footerHtml: footerHtml.includes(">For mer info: meloya.no<")
      ? ""
      : footerHtml,
    baseSize:
      typeof raw.baseSize === "number"
        ? Math.min(36, Math.max(12, raw.baseSize))
        : 20,
    textScale: Math.min(2, Math.max(0.5, scale)),
    appearance: normalizeAppearance(raw.appearance),
  };
}

/** Converts a draft or template from the earlier section based builder. */
export function fromLegacyDocument(
  value: unknown,
  appearance: unknown,
): PdfBuilderDocument | null {
  const raw = asRecord(value);
  if (!raw || !Array.isArray(raw.sections)) return null;

  let html = "";
  if (asString(raw.title))
    html += paragraph("h1", asString(raw.title), raw.titleAlign);
  if (asString(raw.subtitle)) {
    html += paragraph("h3", asString(raw.subtitle), raw.subtitleAlign);
  }

  for (const item of raw.sections) {
    const section = asRecord(item);
    if (!section) continue;
    const heading = asString(section.heading);
    const body = asString(section.body);
    if (heading) html += paragraph("h2", heading, section.align);
    if (!body) continue;

    if (section.style === "checklist") {
      const items = body
        .split("\n")
        .map((line) => line.replace(/^[-*]\s*/, "").trim())
        .filter(Boolean)
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join("");
      if (items) html += `<ul>${items}</ul>`;
    } else {
      html += paragraph(
        section.style === "note" ? "blockquote" : "p",
        body,
        section.align,
      );
    }
  }

  const footer = asString(raw.footer);
  return {
    html,
    footerHtml: footer ? paragraph("p", footer, raw.footerAlign) : "",
    baseSize: 20,
    textScale: 1,
    appearance: normalizeAppearance(appearance),
  };
}

export function normalizeTemplate(value: unknown): PdfBuilderTemplate | null {
  const raw = asRecord(value);
  if (!raw) return null;

  const document =
    normalizeDocument(raw.document) ??
    fromLegacyDocument(raw.starterDocument, raw.starterAppearance);
  if (!document) return null;

  return {
    id: asString(raw.id) || `custom-${Math.random().toString(36).slice(2, 10)}`,
    name: asString(raw.name) || "Uten navn",
    description: asString(raw.description),
    document,
    isCustom: true,
  };
}

/** What is filled in before the page is laid out. */
export type PdfSetupInput = {
  templateId: string;
  title: string;
  ingress: string;
  description: string;
  footer: string;
  paletteId: string;
  imageUrl: string | null;
  imagePlacement: PdfImagePlacement;
  imageSize: PdfImageSize;
};

const BULLET = /^[-*•]\s*/;
const CLOCK = /^(kl\.?\s*)?\d{1,2}[.:]\d{2}/i;

function list(tag: "ul" | "ol", lines: string[], marker: RegExp): string {
  const items = lines
    .map((line) => `<li>${escapeHtml(line.replace(marker, ""))}</li>`)
    .join("");
  return `<${tag}>${items}</${tag}>`;
}

/** Turns plain text into the blocks that suit the chosen template. */
function layoutDescription(
  description: string,
  templateId: string,
  align: string,
): string {
  // A blank line starts a new block.
  const blocks = description
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    )
    .filter((block) => block.length > 0);

  return blocks
    .map((lines) => {
      if (lines.every((line) => BULLET.test(line))) {
        return list("ul", lines, BULLET);
      }
      if (templateId === "instruction" && lines.length > 1) {
        return list("ol", lines, /^(\d+[.)]|[-*•])\s*/);
      }
      if (templateId === "program") {
        return lines
          .map((line) => paragraph(CLOCK.test(line) ? "h2" : "p", line, align))
          .join("");
      }
      return paragraph("p", lines.join("\n"), align);
    })
    .join("");
}

/** Lays out a finished page. The logo choice is kept from earlier. */
export function buildDocument(
  input: PdfSetupInput,
  current: PdfBuilderAppearance,
): PdfBuilderDocument {
  const chosen =
    pdfBuilderTemplates.find((item) => item.id === input.templateId) ??
    pdfBuilderTemplates[0];
  const centered = chosen.id === "poster" || chosen.id === "program";
  const align = centered ? "center" : "left";

  const title = input.title.trim();
  const ingress = input.ingress.trim();
  const html =
    (title ? paragraph("h1", title, align) : "") +
    (ingress ? paragraph("h3", ingress, align) : "") +
    layoutDescription(input.description, chosen.id, align);

  return {
    html,
    footerHtml: input.footer.trim()
      ? paragraph("p", input.footer.trim(), align)
      : "",
    baseSize: chosen.document.baseSize,
    textScale: 1,
    appearance: {
      ...defaultAppearance,
      paletteId: input.paletteId,
      backgroundImageUrl: input.imageUrl,
      imagePlacement: input.imagePlacement,
      imageSize: input.imageSize,
      logoImageUrl: current.logoImageUrl,
      showLogo: current.showLogo,
    },
  };
}
