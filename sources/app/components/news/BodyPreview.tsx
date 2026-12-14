import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import SanityPortableTextRN from "@/components/util/SanityPortableText";
import { ZoomImage } from "@/components/news/blocks/media";
import { newsPhotoUrl } from "@/lib/newsSubmissions";

/** A suggested article's body, rendered like the real article. Photos still in Storage are shown from their download URL. */
export default function BodyPreview({ body }: { body: any[] }) {
    const [urls, setUrls] = useState<Record<string, string>>({});
    useEffect(() => {
        let live = true;
        const paths = body.flatMap((b) => [b?.imagePath, b?.videoPath, ...(b?.items ?? []).map((i: any) => i?.videoPath)]).filter((p): p is string => typeof p === "string");
        Promise.all(paths.map(async (p) => [p, await newsPhotoUrl(p).catch(() => "")] as const)).then((e) => live && setUrls(Object.fromEntries(e)));
        return () => { live = false; };
    }, [body]);

    // Runs of ordinary blocks go through the real renderer together (so lists stay lists); our own photos are drawn between them.
    const parts = useMemo(() => {
        const out: ({ kind: "pt"; value: any[] } | { kind: "img"; path: string; caption?: string })[] = [];
        for (const b of body) {
            if (b?._type === "image" && b.imagePath) out.push({ kind: "img", path: b.imagePath, caption: b.caption });
            else {
                const blk = b?._type === "video" && b.videoPath ? { ...b, fileUrl: urls[b.videoPath] } : b?._type === "gallery" ? { ...b, items: (b.items ?? []).map((i: any) => (i.videoPath ? { ...i, fileUrl: urls[i.videoPath] } : i)) } : b;
                const last = out[out.length - 1];
                if (last?.kind === "pt") last.value.push(blk); else out.push({ kind: "pt", value: [blk] });
            }
        }
        return out;
    }, [body, urls]);

    return (
        <View>
            {parts.map((p, i) => p.kind === "pt" ? <SanityPortableTextRN key={i} value={p.value} /> : urls[p.path] ? (
                <View key={i} style={{ marginVertical: 10 }}><ZoomImage uri={urls[p.path]} aspect={4 / 3} caption={p.caption} style={{ borderRadius: 14 }} /></View>
            ) : <View key={i} style={{ height: 120 }}><Image source={undefined} /></View>)}
        </View>
    );
}
