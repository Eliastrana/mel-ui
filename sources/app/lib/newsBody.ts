import { urlFor } from "@/lib/sanityImageUrl";

/**
 * The article editor works on simple blocks; text carries its formatting as light markup:
 *   **fet**   *kursiv*   __understreket__   [tekst](https://lenke)   (a backslash escapes the next character)
 * `toBody` turns the blocks into Portable Text (what Sanity stores), `fromBody` goes back, so an existing article can be edited.
 */
export type TextStyle = "normal" | "h1" | "h2" | "h3" | "blockquote";
export type ListKind = "bullet" | "number";

export type EBlock =
    | { key: string; type: "text"; style: TextStyle; list?: ListKind; text: string }
    | { key: string; type: "image"; uri?: string; imagePath?: string; assetRef?: string; caption: string }
    | { key: string; type: "poll"; question: string; options: string[] }
    | { key: string; type: "video"; url: string; caption: string; file?: unknown; /** A video picked from the phone, not uploaded yet. */ uri?: string; sizeMB?: number; videoPath?: string }
    | { key: string; type: "gallery"; title: string; items: { url: string; caption: string; file?: unknown; poster?: unknown; uri?: string; sizeMB?: number; videoPath?: string }[] }
    | { key: string; type: "embed"; code: string; title: string }
    /** An arrangement placed in the article in the studio; kept as it is when the article is edited here. */
    | { key: string; type: "event"; eventId: string; title: string };

export const newKey = () => Math.random().toString(36).slice(2, 12);
export const emptyText = (): EBlock => ({ key: newKey(), type: "text", style: "normal", text: "" });

type Span = { _type: "span"; _key: string; text: string; marks: string[] };
type LinkDef = { _key: string; _type: "link"; href: string };

/** Markup → spans + link definitions. */
export function parseInline(src: string): { children: Span[]; markDefs: LinkDef[] } {
    const markDefs: LinkDef[] = [];
    const children: Span[] = [];
    let strong = false, em = false, under = false;
    let buf = "";
    const flush = () => {
        if (!buf) return;
        const marks = [strong && "strong", em && "em", under && "underline"].filter(Boolean) as string[];
        children.push({ _type: "span", _key: newKey(), text: buf, marks });
        buf = "";
    };
    const defFor = (href: string) => {
        let d = markDefs.find((x) => x.href === href);
        if (!d) { d = { _key: newKey(), _type: "link", href }; markDefs.push(d); }
        return d._key;
    };
    let i = 0;
    while (i < src.length) {
        const c = src[i];
        if (c === "\\" && i + 1 < src.length) { buf += src[i + 1]; i += 2; continue; }
        if (c === "[") {
            const m = src.slice(i).match(/^\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/);
            if (m) {
                flush();
                const k = defFor(m[2]);
                // The link text may itself carry formatting.
                for (const s of parseInline(m[1]).children) children.push({ ...s, marks: [...s.marks, k] });
                i += m[0].length;
                continue;
            }
        }
        if (src.startsWith("**", i)) { flush(); strong = !strong; i += 2; continue; }
        if (src.startsWith("__", i)) { flush(); under = !under; i += 2; continue; }
        if (c === "*") { flush(); em = !em; i += 1; continue; }
        buf += c;
        i += 1;
    }
    flush();
    return { children: children.length ? children : [{ _type: "span", _key: newKey(), text: "", marks: [] }], markDefs };
}

const esc = (t: string) => t.replace(/([\\*_\[])/g, "\\$1");

/** Spans → markup. */
export function toInline(children: any[], markDefs: any[] = []): string {
    return (children ?? []).map((c) => {
        let t = esc(String(c?.text ?? ""));
        const marks: string[] = c?.marks ?? [];
        const href = marks.map((m) => markDefs.find((d) => d._key === m && d._type === "link")?.href).find(Boolean);
        if (marks.includes("underline")) t = `__${t}__`;
        if (marks.includes("em")) t = `*${t}*`;
        if (marks.includes("strong")) t = `**${t}**`;
        if (href) t = `[${t}](${href})`;
        return t;
    }).join("");
}

/** A readable one-line summary of the body, for lists. */
export const plainText = (body: any[] | undefined) =>
    (body ?? []).filter((b) => b?._type === "block").map((b) => (b.children ?? []).map((c: any) => c.text).join("")).join(" ").replace(/\s+/g, " ").trim();

type Upload = (uri: string, kind: "image" | "video") => Promise<string>;

/** Blocks → Portable Text; new local photos are uploaded through `upload` (which returns the Storage path). */
export async function toBody(blocks: EBlock[], upload: Upload): Promise<any[]> {
    const out: any[] = [];
    for (const b of blocks) {
        if (b.type === "text") {
            if (!b.text.trim()) continue;
            const { children, markDefs } = parseInline(b.text);
            out.push({ _type: "block", _key: b.key, style: b.style, ...(b.list ? { listItem: b.list, level: 1 } : {}), markDefs, children });
        } else if (b.type === "image") {
            const caption = b.caption.trim() || undefined;
            if (b.imagePath) out.push({ _type: "image", _key: b.key, imagePath: b.imagePath, ...(caption ? { caption } : {}) });
            else if (b.assetRef) out.push({ _type: "image", _key: b.key, asset: { _type: "reference", _ref: b.assetRef }, ...(caption ? { caption } : {}) });
            else if (b.uri) out.push({ _type: "image", _key: b.key, imagePath: await upload(b.uri, "image"), ...(caption ? { caption } : {}) });
        } else if (b.type === "poll") {
            const options = b.options.map((o) => o.trim()).filter(Boolean);
            if (b.question.trim() && options.length >= 2) out.push({ _type: "poll", _key: b.key, question: b.question.trim(), options: options.map((label) => ({ _type: "pollOption", _key: newKey(), label })) });
        } else if (b.type === "video") {
            const videoPath = b.videoPath ?? (b.uri ? await upload(b.uri, "video") : undefined);
            if (b.url.trim() || b.file || videoPath) out.push({ _type: "video", _key: b.key, url: b.url.trim(), caption: b.caption.trim(), ...(b.file ? { file: b.file } : {}), ...(videoPath ? { videoPath } : {}) });
        } else if (b.type === "gallery") {
            const items: any[] = [];
            for (const i of b.items) {
                const videoPath = i.videoPath ?? (i.uri ? await upload(i.uri, "video") : undefined);
                if (i.url.trim() || i.file || videoPath) items.push({ _type: "galleryVideo", _key: newKey(), url: i.url.trim(), caption: i.caption.trim(), ...(i.file ? { file: i.file } : {}), ...(videoPath ? { videoPath } : {}), ...(i.poster ? { poster: i.poster } : {}) });
            }
            if (items.length) out.push({ _type: "gallery", _key: b.key, title: b.title.trim(), items });
        } else if (b.type === "event") {
            out.push({ _type: "eventRef", _key: b.key, event: { _type: "reference", _ref: b.eventId } });
        } else if (b.type === "embed") {
            if (b.code.trim()) out.push({ _type: "iframeEmbed", _key: b.key, iframeCode: b.code.trim(), title: b.title.trim() });
        }
    }
    return out;
}

const fileRef = (f: any) => (f?.asset?._ref ? { _type: "file", asset: { _type: "reference", _ref: f.asset._ref } } : undefined);

/** Portable Text (from Sanity, or a stored suggestion) → editor blocks. `resolve` gives a display URL for a Storage path. */
export function fromBody(body: any[] | undefined, resolve?: (imagePath: string) => string | undefined): EBlock[] {
    const out: EBlock[] = [];
    for (const b of body ?? []) {
        const key = b?._key ?? newKey();
        switch (b?._type) {
            case "block":
                out.push({ key, type: "text", style: (["h1", "h2", "h3", "blockquote"].includes(b.style) ? b.style : "normal") as TextStyle, list: b.listItem === "bullet" || b.listItem === "number" ? b.listItem : undefined, text: toInline(b.children, b.markDefs) });
                break;
            case "image": {
                const ref = b.asset?._ref as string | undefined;
                out.push({ key, type: "image", imagePath: b.imagePath, assetRef: ref, uri: b.imagePath ? resolve?.(b.imagePath) : ref ? urlFor(b).width(900).fit("max").auto("format").url() : undefined, caption: b.caption ?? "" });
                break;
            }
            case "poll":
                out.push({ key, type: "poll", question: b.question ?? "", options: (b.options ?? []).map((o: any) => o.label ?? "") });
                break;
            case "video":
                out.push({ key, type: "video", url: b.url ?? "", caption: b.caption ?? "", file: fileRef(b.file), videoPath: b.videoPath });
                break;
            case "gallery":
                out.push({ key, type: "gallery", title: b.title ?? "", items: (b.items ?? []).map((i: any) => ({ url: i.url ?? "", caption: i.caption ?? "", file: fileRef(i.file), videoPath: i.videoPath, poster: i.poster?.asset?._ref ? { _type: "image", asset: { _type: "reference", _ref: i.poster.asset._ref } } : undefined })) });
                break;
            case "eventRef": {
                const eventId = b.event?._ref ?? b.event?._id;
                if (eventId) out.push({ key, type: "event", eventId: String(eventId).replace(/^drafts\./, ""), title: b.event?.title ?? "" });
                break;
            }
            case "iframeEmbed":
                out.push({ key, type: "embed", code: b.iframeCode ?? "", title: b.title ?? "" });
                break;
        }
    }
    return out.length ? out : [emptyText()];
}
