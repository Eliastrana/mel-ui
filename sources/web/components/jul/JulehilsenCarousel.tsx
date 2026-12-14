// components/julehilsen/JulehilsenCarousel.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
    addDoc,
    collection,
    limit,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    type DocumentData,
    type QueryDocumentSnapshot,
} from "firebase/firestore";
import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";

import { db } from "@/lib/firebaseClient";
import { useAuth } from "@/components/auth/AuthProvider";
import AnimatedModal from "@/components/ui/AnimatedModal";

type Julehilsen = {
    id: string;
    uid: string;
    displayName: string;
    imageUrl: string;
    text: string;
    emoji: string;
    createdAt?: unknown;
};

function toJulehilsen(
    docSnap: QueryDocumentSnapshot<DocumentData>,
): Julehilsen | null {
    const v = docSnap.data();
    const uid = v.uid as string | undefined;
    const displayName = v.displayName as string | undefined;
    const imageUrl = v.imageUrl as string | undefined;
    const text = v.text as string | undefined;
    const emoji = v.emoji as string | undefined;

    if (
        typeof uid !== "string" ||
        typeof displayName !== "string" ||
        typeof imageUrl !== "string" ||
        typeof text !== "string" ||
        typeof emoji !== "string"
    ) {
        return null;
    }

    return {
        id: docSnap.id,
        uid,
        displayName,
        imageUrl,
        text,
        emoji,
        createdAt: v.createdAt,
    };
}

export default function JulehilsenCarousel() {
    const { user } = useAuth();

    const [items, setItems] = useState<Julehilsen[]>([]);
    const [loading, setLoading] = useState(true);

    const [open, setOpen] = useState(false);
    const [emoji, setEmoji] = useState("🎄");
    const [text, setText] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const scrollRef = useRef<HTMLDivElement | null>(null);

    const previewUrl = useMemo(() => {
        if (!file) return null;
        return URL.createObjectURL(file);
    }, [file]);

    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    useEffect(() => {
        const col = collection(db, "julehilsener");
        const q = query(col, orderBy("createdAt", "desc"), limit(50));

        const unsub = onSnapshot(
            q,
            (snap) => {
                const list = snap.docs
                    .map(toJulehilsen)
                    .filter((x): x is Julehilsen => x !== null);
                setItems(list);
                setLoading(false);
            },
            (err) => {
                console.error("Kunne ikke laste julehilsener:", err);
                setLoading(false);
            },
        );

        return () => unsub();
    }, []);

    const canSubmit =
        !!user && !!file && text.trim().length > 0 && emoji.trim().length > 0;

    const resetForm = () => {
        setEmoji("🎄");
        setText("");
        setFile(null);
        setErrorMsg(null);
    };

    const scrollByCards = (dir: -1 | 1) => {
        const el = scrollRef.current;
        if (!el) return;
        const cardWidth = 320; // omtrent
        el.scrollBy({ left: dir * (cardWidth + 16), behavior: "smooth" });
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const fileList = event.target.files;
        if (!fileList || fileList.length === 0) {
            setFile(null);
            return;
        }

        const f = fileList[0];

        if (!f.type.startsWith("image/")) {
            setErrorMsg("Filen må være et bilde.");
            setFile(null);
            return;
        }

        setErrorMsg(null);
        setFile(f);
    };

    const handleRemoveImage = () => {
        setFile(null);
    };

    const handleSubmit = async () => {
        setErrorMsg(null);

        if (!user) {
            setErrorMsg("Du må være logget inn.");
            return;
        }
        if (!file) {
            setErrorMsg("Du må laste opp et bilde.");
            return;
        }
        if (!text.trim()) {
            setErrorMsg("Du må skrive en hilsen.");
            return;
        }
        if (!emoji.trim()) {
            setErrorMsg("Du må velge en emoji.");
            return;
        }

        setSubmitting(true);
        try {
            // 1) Upload bilde til Firebase Storage (samme måte som i koden din)
            const storage = getStorage();
            const safeName = file.name.replace(/[^\w.\-]+/g, "_");
            const path = `julehilsen/${user.uid}/${Date.now()}_${safeName}`;
            const storageRef = ref(storage, path);

            await uploadBytes(storageRef, file, { contentType: file.type });
            const imageUrl = await getDownloadURL(storageRef);

            // 2) Lagre dokument i Firestore
            await addDoc(collection(db, "julehilsener"), {
                uid: user.uid,
                displayName: user.displayName ?? "Uten navn",
                imageUrl,
                text: text.trim(),
                emoji: emoji.trim(),
                createdAt: serverTimestamp(),
            });

            // 3) Close + reset
            setOpen(false);
            resetForm();

            // 4) scroll til start (nyeste først)
            requestAnimationFrame(() => {
                scrollRef.current?.scrollTo({ left: 0, behavior: "smooth" });
            });
        } catch (err) {
            console.error("Kunne ikke publisere julehilsen:", err);
            setErrorMsg("Kunne ikke publisere julehilsen. Prøv igjen.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section className="w-full">
            {/* Header */}
            <div className="mb-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                    <h2 className="text-3xl font-semibold text-gray-900 dark:text-neutral-100">
                        Julehilsener
                    </h2>
                    <p className="text-base text-gray-500 dark:text-neutral-400">
                        Sveip bortover for å se hilsener 🎅
                    </p>
                    <p className="text-base text-gray-500 font-bold mt-2 dark:text-neutral-400">
                        Legg til din egen hilsen!
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => scrollByCards(-1)}
                        className="hidden sm:inline-flex items-center justify-center rounded-full border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 shadow-sm hover:bg-gray-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                        aria-label="Forrige"
                        title="Forrige"
                    >
                          <span className="material-symbols-outlined">
                            arrow_back
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => scrollByCards(1)}
                        className="hidden sm:inline-flex items-center justify-center rounded-full border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 shadow-sm hover:bg-gray-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                        aria-label="Neste"
                        title="Neste"
                    >
                        <span className="material-symbols-outlined">
                            arrow_forward
                        </span>
                    </button>

                    {user ? (
                        <button
                            type="button"
                            onClick={() => setOpen(true)}
                            className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-red-700"
                        >
                            <span className="text-base leading-none">➕</span>
                            Legg til
                        </button>
                    ) : (
                        <div className="rounded-full border border-gray-200 bg-white px-3 py-2 text-xs text-gray-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                            Logg inn for å legge til
                        </div>
                    )}
                </div>
            </div>

            {/* Carousel */}
            <div className="relative">
                <div
                    ref={scrollRef}
                    className={[
                        "flex gap-4 overflow-x-auto pb-2",
                        "snap-x snap-mandatory",
                        "[-ms-overflow-style:none] [scrollbar-width:none]",
                    ].join(" ")}
                    style={{ WebkitOverflowScrolling: "touch" }}
                >
                    <style jsx>{`
            div::-webkit-scrollbar {
              display: none;
            }
          `}</style>

                    {loading ? (
                        Array.from({ length: 6 }).map((_, i) => (
                            <div
                                key={i}
                                className="snap-start w-[280px] shrink-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
                            >
                                <div className="h-[180px] animate-pulse bg-gray-100 dark:bg-neutral-800" />
                                <div className="p-3">
                                    <div className="h-4 w-3/4 animate-pulse rounded bg-gray-100 dark:bg-neutral-800" />
                                    <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-gray-100 dark:bg-neutral-800" />
                                </div>
                            </div>
                        ))
                    ) : items.length === 0 ? (
                        <div className="snap-start w-full rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-sm text-gray-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                            Ingen julehilsener enda.{" "}
                            {user ? "Vær den første 🎁" : "Logg inn for å legge til 🎄"}
                        </div>
                    ) : (
                        items.map((it) => (
                            <article
                                key={it.id}
                                className="snap-start w-[280px] shrink-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
                            >
                                <div className="relative h-[180px] w-full bg-gray-100 dark:bg-neutral-800">
                                    <Image
                                        src={it.imageUrl}
                                        alt="Julehilsen"
                                        fill
                                        className="object-cover"
                                        sizes="280px"
                                    />
                                    <div className="absolute left-2 top-2 rounded-full   text-3xl text-white">
                                        {it.emoji}
                                    </div>
                                </div>

                                <div className="p-3">
                                    <p className="line-clamp-3 text-sm text-gray-900 dark:text-neutral-100">
                                        {it.text}
                                    </p>
                                    <div className="mt-2 text-xs text-gray-500 dark:text-neutral-400">
                                        — {it.displayName}
                                    </div>
                                </div>
                            </article>
                        ))
                    )}
                </div>
            </div>

            {/* Modal: add julehilsen */}
            <AnimatedModal
                isOpen={open}
                onClose={() => {
                    if (submitting) return;
                    setOpen(false);
                }}
                title="Legg til julehilsen"
                description="Last opp et bilde + skriv en kort hilsen og legg til en emoji."
                maxWidthClassName="max-w-2xl"
                disableCloseWhile={submitting}
            >
                {!user ? (
                    <div className="text-sm text-gray-700 dark:text-neutral-200">
                        Du må være logget inn for å legge til julehilsen.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {errorMsg && (
                            <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
                                {errorMsg}
                            </div>
                        )}

                        {/* Upload (samme UX-stil som NewListingModal) */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Bilde</label>
                            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center text-sm text-gray-600 transition-colors hover:border-red-600 hover:bg-red-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-red-400 dark:hover:bg-neutral-800">
                <span className="mb-1 font-medium">
                  Klikk for å laste opp et bilde
                </span>
                                <span className="text-xs text-gray-500 dark:text-neutral-400">
                  PNG eller JPG, maks ca. 8 MB
                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    className="sr-only"
                                    disabled={submitting}
                                />
                            </label>

                            {previewUrl && (
                                <div className="mt-2 space-y-2">
                                    <div className="h-48 overflow-hidden rounded-2xl border border-gray-200 dark:border-neutral-800">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={previewUrl}
                                            alt="Forhåndsvisning"
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleRemoveImage}
                                        disabled={submitting}
                                        className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                                    >
                                        Fjern bilde
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Text + emoji */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr,140px]">
                            <div>
                                <label className="mb-2 block text-sm font-medium">Hilsen</label>
                                <textarea
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    rows={3}
                                    placeholder="God jul fra meg 🎁"
                                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none focus:border-red-500 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100"
                                    disabled={submitting}
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">Emoji</label>
                                <input
                                    value={emoji}
                                    onChange={(e) => setEmoji(e.target.value)}
                                    maxLength={4}
                                    placeholder="🎄"
                                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none focus:border-red-500 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100"
                                    disabled={submitting}
                                />
                                <p className="mt-2 text-xs text-gray-500 dark:text-neutral-400">
                                    Skriv en emoji (f.eks. 🎅 ❄️ 🕯️)
                                </p>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => {
                                    if (submitting) return;
                                    setOpen(false);
                                }}
                                className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                                disabled={submitting}
                            >
                                Avbryt
                            </button>

                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={!canSubmit || submitting}
                                className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {submitting ? "Publiserer…" : "Publiser"}
                            </button>
                        </div>
                    </div>
                )}
            </AnimatedModal>
        </section>
    );
}
