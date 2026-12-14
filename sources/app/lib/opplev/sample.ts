import type { Opplev } from "@/lib/queries/opplev";

/** Kun for utvikling (`/opplev/demo`): et eksempelsted så skjermene kan sees uten innhold i Sanity. */
export const DEMO_SLUG = "demo";
export const DEMO: Opplev = {
    _id: "demo",
    slug: "demo",
    title: "Gamle kaia på Meløysund",
    description: "Her la dampskipet til i over hundre år, og her ble store deler av øyas historie skrevet.",
    imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1400",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    lyrics: [
        { start: 0, text: "Her, ved kaia, begynner historien." },
        { start: 6, text: "I over hundre år la dampskipet til akkurat her." },
        { start: 13, text: "Folk kom og gikk, med kofferter, fisk og nyheter." },
        { start: 21, text: "Se opp mot det røde naustet på andre siden av sundet." },
        { start: 29, text: "Det er fortsatt like skjevt som den gangen." },
        { start: 37, text: "Og når du går videre, hører du mer." },
    ],
    moments: [{ start: 21, imageUrl: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=1200", caption: "Naustet sett fra kaia, slik det så ut i 1923", prompt: "Åpne telefonen og se bildet" }],
    area: { kind: "circle", center: { lat: 66.83106, lng: 13.55474 }, radius: 60 },
    cooldownMinutes: 60,
    body: [
        { _type: "block", _key: "a", style: "normal", markDefs: [], children: [{ _type: "span", _key: "a1", text: "Kaia på Meløysund var i mange år øyas port mot resten av landet. Her gikk postbåten, og her kom de første turistene.", marks: [] }] },
        { _type: "block", _key: "b", style: "h2", markDefs: [], children: [{ _type: "span", _key: "b1", text: "Handel og ferdsel", marks: [] }] },
        { _type: "block", _key: "c", style: "normal", markDefs: [], children: [{ _type: "span", _key: "c1", text: "Fra kaia ble fisk sendt sørover, og varer ble hentet inn til butikkene på øya.", marks: [] }] },
    ],
};
