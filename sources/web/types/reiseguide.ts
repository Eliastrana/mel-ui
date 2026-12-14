import type { PortableTextBlock } from "@portabletext/types";
import type { Kategori } from "@/types/sanity";
import type { LocationCardData } from "@/components/lokasjoner/types";

export type ReiseguideStepKind =
    | "arrival"
    | "transport"
    | "shopping"
    | "food"
    | "sleep"
    | "experience"
    | "other";

export type ReiseguideStep = {
    title: string;
    kind?: ReiseguideStepKind;
    body?: PortableTextBlock[];
    locations?: LocationCardData[];
};

export type Reiseguide = {
    _id: string;
    title: string;
    slug: string;
    description?: string;
    coverImageUrl?: string | null;
    intro?: PortableTextBlock[];
    steps: ReiseguideStep[];
};