import AsyncStorage from "@react-native-async-storage/async-storage";
import { Asset } from "expo-asset";
import { Directory, File, Paths } from "expo-file-system";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import {
    normalizeDocument,
    normalizeTemplate,
    type PdfBuilderDocument,
    type PdfBuilderTemplate,
} from "./model";

const SITE = "https://www.meloya.no";
const DRAFT_KEY = "pdf-builder.draft.v3";
const TEMPLATES_KEY = "pdf-builder.custom-templates.v3";

async function readJson(key: string): Promise<unknown> {
    try {
        const raw = await AsyncStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export async function loadDraft(): Promise<PdfBuilderDocument | null> {
    return normalizeDocument(await readJson(DRAFT_KEY));
}

export async function saveDraft(doc: PdfBuilderDocument): Promise<void> {
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(doc));
}

export async function loadTemplates(): Promise<PdfBuilderTemplate[]> {
    const stored = await readJson(TEMPLATES_KEY);
    if (!Array.isArray(stored)) return [];
    return stored.map(normalizeTemplate).filter((item): item is PdfBuilderTemplate => item !== null);
}

export async function saveTemplates(templates: PdfBuilderTemplate[]): Promise<void> {
    await AsyncStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
}

/* ------------------------------ Pictures ------------------------------ */

export type PresetImage = { ref: string; label: string; thumbnail: string };

/** The site's image optimiser: the originals are many megabytes. */
const optimised = (path: string, width: 384 | 1920) => `${SITE}/_next/image?url=${encodeURIComponent(path)}&w=${width}&q=75`;

export const presetThumbnail = (ref: string) => optimised(ref.slice("preset:".length), 384);

export async function fetchPresetImages(): Promise<PresetImage[]> {
    const response = await fetch(`${SITE}/api/pdf-builder/background-images`);
    const data = (await response.json()) as { images?: { url: string; label: string }[] };
    return (data.images ?? []).map((image) => ({
        ref: `preset:${image.url}`,
        label: image.label,
        thumbnail: optimised(image.url, 384),
    }));
}

/** Chosen pictures are kept as files; only their names go in the draft. */
const ownImages = () => new Directory(Paths.document, "pdf-builder");

/** Where a chosen picture is on the phone, to show it. */
export const ownImageUri = (ref: string) => new File(ownImages(), ref.slice("file:".length)).uri;

/** Opens the photo library. Returns a reference to the copy, or null if cancelled. */
export async function pickImage(kind: "photo" | "logo"): Promise<string | null> {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
    if (picked.canceled) return null;
    const { uri, width, height } = picked.assets[0];

    const max = kind === "logo" ? 600 : 1600;
    const resize = Math.max(width, height) > max ? [{ resize: width >= height ? { width: max } : { height: max } }] : [];
    // A logo keeps its transparency.
    const png = kind === "logo";
    const result = await ImageManipulator.manipulateAsync(uri, resize, {
        compress: 0.82,
        format: png ? ImageManipulator.SaveFormat.PNG : ImageManipulator.SaveFormat.JPEG,
    });

    ownImages().create({ idempotent: true, intermediates: true });
    const name = `${kind}-${Date.now()}.${png ? "png" : "jpg"}`;
    new File(result.uri).copy(new File(ownImages(), name));
    return `file:${name}`;
}

const dataUris = new Map<string, Promise<string>>();

async function readDataUri(ref: string): Promise<string> {
    let file: File;
    if (ref.startsWith("file:")) {
        file = new File(ownImages(), ref.slice("file:".length));
    } else {
        const path = ref.slice("preset:".length);
        const folder = new Directory(Paths.cache, "pdf-builder");
        folder.create({ idempotent: true, intermediates: true });
        file = new File(folder, path.replace(/[^a-z0-9.]+/gi, "_"));
        if (!file.exists) await File.downloadFileAsync(optimised(path, 1920), file);
    }
    const type = file.name.endsWith(".png") ? "image/png" : "image/jpeg";
    return `data:${type};base64,${await file.base64()}`;
}

/** The page and the PDF get pictures as data, so the PDF needs no network. */
export function imageData(ref: string | null): Promise<string | null> {
    if (!ref) return Promise.resolve(null);
    let data = dataUris.get(ref);
    if (!data) {
        data = readDataUri(ref);
        data.catch(() => dataUris.delete(ref)); // try again next time
        dataUris.set(ref, data);
    }
    return data;
}

/* ------------------------------- Fonts -------------------------------- */

let fonts: Promise<string> | null = null;

export function fontFaces(): Promise<string> {
    fonts ??= Promise.all(
        [
            { source: require("@/assets/fonts/Redaction-Regular.ttf"), weight: 400, style: "normal" },
            { source: require("@/assets/fonts/Redaction-Italic.ttf"), weight: 400, style: "italic" },
            { source: require("@/assets/fonts/Redaction-Bold.ttf"), weight: 700, style: "normal" },
        ].map(async ({ source, weight, style }) => {
            const asset = await Asset.fromModule(source).downloadAsync();
            const data = await new File(asset.localUri ?? asset.uri).base64();
            return `@font-face{font-family:"Redaction";font-weight:${weight};font-style:${style};src:url(data:font/ttf;base64,${data}) format("truetype");}`;
        }),
    ).then((faces) => faces.join(""));
    return fonts;
}
