import { auth, db, storage } from "@/lib/firebaseClient";
import {
  addDoc,
  collection,
  deleteField,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type Timestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";

export const meloydaganLocationIconOptions = [
  { key: "star", label: "Scene" },
  { key: "music", label: "Musikk" },
  { key: "food", label: "Mat" },
  { key: "people", label: "Samlingspunkt" },
  { key: "boat", label: "Båt" },
  { key: "fire", label: "Bål" },
  { key: "market", label: "Marked" },
  { key: "parking", label: "Parkering" },
] as const;

export type MeloydaganLocationIconKey =
  (typeof meloydaganLocationIconOptions)[number]["key"];

export const meloydaganEventEmojiOptions = [
  "🎉",
  "🎶",
  "🎤",
  "🎭",
  "🍔",
  "☕️",
  "🔥",
  "⚽️",
  "🎨",
  "🛍️",
  "🚤",
  "👨‍👩‍👧‍👦",
] as const;

export type MeloydaganEventEmoji =
  (typeof meloydaganEventEmojiOptions)[number];

export const meloydaganTipEmojiOptions = [
  "🎟️",
  "📍",
  "🍔",
  "☕️",
  "🅿️",
  "🚌",
  "🚻",
  "♿️",
  "⛺️",
  "📸",
  "☎️",
  "🌦️",
] as const;

export type MeloydaganTipEmoji =
  (typeof meloydaganTipEmojiOptions)[number];

export const meloydaganColorPresets = [
  "#0f766e",
  "#90e0ef",
  "#8b5cf6",
  "#b45309",
  "#dc2626",
  "#be185d",
  "#4d7c0f",
  "#111827",
];

export const meloydaganOverviewAccordionDefaults = {
  tickets:
    "Vi har kun to typer billetter for festivalen;\nEarlybird 299,- t.o.m. 14. juni.\nOrdinær billett 499,-\nInkluderer festivalpass med camp.",
  camp:
    "Campområdet er på Lille Herstrand og vises på kartet. Ta med teltet og bli med på festivalstemninga!",
  serving:
    "I naustet blir det salg av ferske reker og fiskeburgere fra svært lokale fiskere. Og ikke minst drikke med og uten alkohol og en førsteklasses pizza!",
  transport:
    'Det går både ferge og hurtigbåt fra Ørnes til Meløya, samt buss fra kaia hvis du ikke tar med deg bilen.\nDu kan ta med bilen på ferga over eller sette den igjen på Ørnes og ta rutebuss til festivalområdet.\nDu finner mer info om ferga og bussen nederst under "Tips og triks".\nDet blir satt opp RIB-båt med forhåndspåmelding for de som må til fastlandet på kvelden/natta. (blir annonsert når det nærmer seg)',
} as const;

export type MeloydaganOverview = {
  title: string;
  description: string;
  contactInfo?: string;
  accordionTickets?: string;
  accordionCamp?: string;
  accordionServing?: string;
  accordionTransport?: string;
  updatedAt?: Date;
  updatedBy?: string;
};

export type MeloydaganMapAreaPoint = {
  lat: number;
  lng: number;
};

export type MeloydaganMapArea = {
  points: MeloydaganMapAreaPoint[];
  fillColor: string;
  updatedAt?: Date;
};

export type MeloydaganLocation = {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  routeStartLat?: number | null;
  routeStartLng?: number | null;
  routePolyline?: string | null;
  iconKey: MeloydaganLocationIconKey;
  iconColor: string;
  iconImageUrl?: string | null;
  iconImageWidth?: number | null;
  iconImageHeight?: number | null;
  createdAt?: Date;
  updatedAt?: Date;
};

export type MeloydaganEventType = {
  id: string;
  name: string;
  description: string;
  emoji: MeloydaganEventEmoji;
  color: string;
  createdAt?: Date;
  updatedAt?: Date;
};

export type MeloydaganEvent = {
  id: string;
  slug: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  eventTypeId: string;
  locationId: string;
  venueLabel: string;
  sortKey: string;
  imageUrl?: string | null;
  spotifyEmbedUrl?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
};

export type MeloydaganNews = {
  id: string;
  title: string;
  slug: string;
  description: string;
  body: string;
  imageUrl?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
};

export type MeloydaganTip = {
  id: string;
  title: string;
  emoji: MeloydaganTipEmoji;
  linkUrl: string;
  createdAt?: Date;
  updatedAt?: Date;
};

export type MeloydaganGalleryItem = {
  id: string;
  title: string;
  imageUrl: string;
  createdAt?: Date;
  updatedAt?: Date;
};

export type MeloydaganLocationInput = {
  title: string;
  description: string;
  lat: number;
  lng: number;
  routeStartLat?: number | null;
  routeStartLng?: number | null;
  iconKey: MeloydaganLocationIconKey;
  iconColor: string;
  iconImageFile?: File | null;
  iconImageUrl?: string | null;
  iconImageWidth?: number | null;
  iconImageHeight?: number | null;
  removeIconImage?: boolean;
};

export type MeloydaganEventTypeInput = Omit<
  MeloydaganEventType,
  "id" | "createdAt" | "updatedAt"
>;

export type MeloydaganEventInput = Omit<
  MeloydaganEvent,
  "id" | "slug" | "sortKey" | "createdAt" | "updatedAt"
> & {
  imageFile?: File | null;
  removeImage?: boolean;
};

export type MeloydaganNewsInput = {
  title: string;
  description: string;
  body: string;
  imageFile?: File | null;
  imageUrl?: string | null;
  removeImage?: boolean;
};

export type MeloydaganTipInput = Omit<
  MeloydaganTip,
  "id" | "createdAt" | "updatedAt"
>;

export type MeloydaganGalleryItemInput = {
  title: string;
  imageFile?: File | null;
  imageUrl?: string | null;
  removeImage?: boolean;
};

const DEFAULT_OVERVIEW: MeloydaganOverview = {
  title: "Meløydagan",
  description: "Program, steder og oppdateringer for Meløydagan.",
  contactInfo: "",
  accordionTickets: meloydaganOverviewAccordionDefaults.tickets,
  accordionCamp: meloydaganOverviewAccordionDefaults.camp,
  accordionServing: meloydaganOverviewAccordionDefaults.serving,
  accordionTransport: meloydaganOverviewAccordionDefaults.transport,
};
const DEFAULT_MAP_AREA: MeloydaganMapArea = {
  points: [],
  fillColor: "#90e0ef",
};

const OVERVIEW_COLLECTION = "meloydaganMeta";
const OVERVIEW_DOC_ID = "main";
const MAP_AREA_COLLECTION = "meloydaganMapArea";
const MAP_AREA_DOC_ID = "main";
const LOCATIONS_COLLECTION = "meloydaganLocations";
const EVENT_TYPES_COLLECTION = "meloydaganEventTypes";
const EVENTS_COLLECTION = "meloydaganEvents";
const NEWS_COLLECTION = "meloydaganNews";
const TIPS_COLLECTION = "meloydaganTips";
const GALLERY_COLLECTION = "meloydaganGallery";
const EDITORS_COLLECTION = "meloydaganEditors";

function toDate(value: Timestamp | undefined): Date | undefined {
  return value?.toDate();
}

function normalizeLocationIconKey(value: unknown): MeloydaganLocationIconKey {
  const fallback = meloydaganLocationIconOptions[0].key;
  if (typeof value !== "string") return fallback;

  const match = meloydaganLocationIconOptions.find(
    (option) => option.key === value,
  );
  return match?.key ?? fallback;
}

function normalizeEventEmoji(
  value: unknown,
  legacyIconKey?: unknown,
): MeloydaganEventEmoji {
  if (typeof value === "string") {
    const exactMatch = meloydaganEventEmojiOptions.find((emoji) => emoji === value);
    if (exactMatch) return exactMatch;
  }

  switch (legacyIconKey) {
    case "music":
      return "🎶";
    case "food":
      return "🍔";
    case "people":
      return "👨‍👩‍👧‍👦";
    case "boat":
      return "🚤";
    case "fire":
      return "🔥";
    case "market":
      return "🛍️";
    case "parking":
      return "🎉";
    case "star":
      return "🎤";
    default:
      return "🎉";
  }
}

function normalizeTipEmoji(value: unknown): MeloydaganTipEmoji {
  if (typeof value === "string") {
    const exactMatch = meloydaganTipEmojiOptions.find((emoji) => emoji === value);
    if (exactMatch) return exactMatch;
  }

  return meloydaganTipEmojiOptions[0];
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildEventSortKey(input: MeloydaganEventInput): string {
  return [
    input.date || "9999-99-99",
    input.startTime || "99:99",
    input.title.trim().toLocaleLowerCase("no-NB"),
  ].join("_");
}

function normalizeSpotifyEmbedUrl(value: string | null | undefined) {
  if (!value) return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const hostname = parsed.hostname.replace(/^www\./, "");

    if (!hostname.includes("spotify.com")) {
      return trimmed;
    }

    const pathParts = parsed.pathname.split("/").filter(Boolean);
    if (pathParts.length === 0) {
      return trimmed;
    }

    if (pathParts[0] === "embed" && pathParts.length >= 3) {
      return `https://open.spotify.com/embed/${pathParts[1]}/${pathParts[2]}`;
    }

    if (pathParts.length >= 2) {
      return `https://open.spotify.com/embed/${pathParts[0]}/${pathParts[1]}`;
    }

    return trimmed;
  } catch {
    return trimmed;
  }
}

function requireEditor(message: string) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error(message);
  }

  return user;
}

function mapOverviewDoc(data: DocumentData | undefined): MeloydaganOverview {
  if (!data) return DEFAULT_OVERVIEW;

  return {
    title:
      typeof data.title === "string" && data.title.trim().length > 0
        ? data.title
        : DEFAULT_OVERVIEW.title,
    description:
      typeof data.description === "string"
        ? data.description
        : DEFAULT_OVERVIEW.description,
    contactInfo:
      typeof data.contactInfo === "string"
        ? data.contactInfo
        : DEFAULT_OVERVIEW.contactInfo,
    accordionTickets:
      typeof data.accordionTickets === "string"
        ? data.accordionTickets
        : DEFAULT_OVERVIEW.accordionTickets,
    accordionCamp:
      typeof data.accordionCamp === "string"
        ? data.accordionCamp
        : DEFAULT_OVERVIEW.accordionCamp,
    accordionServing:
      typeof data.accordionServing === "string"
        ? data.accordionServing
        : DEFAULT_OVERVIEW.accordionServing,
    accordionTransport:
      typeof data.accordionTransport === "string"
        ? data.accordionTransport
        : DEFAULT_OVERVIEW.accordionTransport,
    updatedAt: toDate(data.updatedAt as Timestamp | undefined),
    updatedBy:
      typeof data.updatedBy === "string" ? data.updatedBy : undefined,
  };
}

function mapMapAreaDoc(data: DocumentData | undefined): MeloydaganMapArea {
  if (!data) return DEFAULT_MAP_AREA;

  const rawPoints = Array.isArray(data.points) ? data.points : [];
  const points = rawPoints
    .map((point) => {
      if (
        point &&
        typeof point === "object" &&
        typeof point.lat === "number" &&
        typeof point.lng === "number"
      ) {
        return {
          lat: point.lat,
          lng: point.lng,
        } satisfies MeloydaganMapAreaPoint;
      }

      return null;
    })
    .filter((point): point is MeloydaganMapAreaPoint => point !== null);

  return {
    points,
    fillColor:
      typeof data.fillColor === "string" ? data.fillColor : DEFAULT_MAP_AREA.fillColor,
    updatedAt: toDate(data.updatedAt as Timestamp | undefined),
  };
}

function mapLocationDoc(d: { id: string; data: () => DocumentData }) {
  const value = d.data();

  return {
    id: d.id,
    title: typeof value.title === "string" ? value.title : "Uten navn",
    description:
      typeof value.description === "string" ? value.description : "",
    lat: typeof value.lat === "number" ? value.lat : 0,
    lng: typeof value.lng === "number" ? value.lng : 0,
    routeStartLat:
      typeof value.routeStartLat === "number" ? value.routeStartLat : null,
    routeStartLng:
      typeof value.routeStartLng === "number" ? value.routeStartLng : null,
    routePolyline:
      typeof value.routePolyline === "string" ? value.routePolyline : null,
    iconKey: normalizeLocationIconKey(value.iconKey),
    iconColor:
      typeof value.iconColor === "string" ? value.iconColor : "#0f766e",
    iconImageUrl:
      typeof value.iconImageUrl === "string" ? value.iconImageUrl : null,
    iconImageWidth:
      typeof value.iconImageWidth === "number" ? value.iconImageWidth : null,
    iconImageHeight:
      typeof value.iconImageHeight === "number" ? value.iconImageHeight : null,
    createdAt: toDate(value.createdAt as Timestamp | undefined),
    updatedAt: toDate(value.updatedAt as Timestamp | undefined),
  } satisfies MeloydaganLocation;
}

function mapEventTypeDoc(d: { id: string; data: () => DocumentData }) {
  const value = d.data();

  return {
    id: d.id,
    name: typeof value.name === "string" ? value.name : "Uten navn",
    description:
      typeof value.description === "string" ? value.description : "",
    emoji: normalizeEventEmoji(value.emoji, value.iconKey),
    color: typeof value.color === "string" ? value.color : "#0f4c81",
    createdAt: toDate(value.createdAt as Timestamp | undefined),
    updatedAt: toDate(value.updatedAt as Timestamp | undefined),
  } satisfies MeloydaganEventType;
}

function mapEventDoc(d: { id: string; data: () => DocumentData }) {
  const value = d.data();

  return {
    id: d.id,
    slug:
      typeof value.slug === "string" && value.slug.trim().length > 0
        ? value.slug
        : slugify(typeof value.title === "string" ? value.title : ""),
    title: typeof value.title === "string" ? value.title : "Uten navn",
    description:
      typeof value.description === "string" ? value.description : "",
    date: typeof value.date === "string" ? value.date : "",
    startTime: typeof value.startTime === "string" ? value.startTime : "",
    endTime: typeof value.endTime === "string" ? value.endTime : "",
    eventTypeId:
      typeof value.eventTypeId === "string" ? value.eventTypeId : "",
    locationId: typeof value.locationId === "string" ? value.locationId : "",
    venueLabel: typeof value.venueLabel === "string" ? value.venueLabel : "",
    imageUrl: typeof value.imageUrl === "string" ? value.imageUrl : null,
    spotifyEmbedUrl:
      typeof value.spotifyEmbedUrl === "string"
        ? normalizeSpotifyEmbedUrl(value.spotifyEmbedUrl)
        : null,
    sortKey:
      typeof value.sortKey === "string"
        ? value.sortKey
        : buildEventSortKey({
            title: typeof value.title === "string" ? value.title : "",
            description:
              typeof value.description === "string" ? value.description : "",
            date: typeof value.date === "string" ? value.date : "",
            startTime:
              typeof value.startTime === "string" ? value.startTime : "",
            endTime: typeof value.endTime === "string" ? value.endTime : "",
            eventTypeId:
              typeof value.eventTypeId === "string" ? value.eventTypeId : "",
            locationId:
              typeof value.locationId === "string" ? value.locationId : "",
            venueLabel:
              typeof value.venueLabel === "string" ? value.venueLabel : "",
            imageUrl:
              typeof value.imageUrl === "string" ? value.imageUrl : null,
            spotifyEmbedUrl:
              typeof value.spotifyEmbedUrl === "string"
                ? normalizeSpotifyEmbedUrl(value.spotifyEmbedUrl)
                : null,
          }),
    createdAt: toDate(value.createdAt as Timestamp | undefined),
    updatedAt: toDate(value.updatedAt as Timestamp | undefined),
  } satisfies MeloydaganEvent;
}

function mapNewsDoc(d: { id: string; data: () => DocumentData }) {
  const value = d.data();
  const title = typeof value.title === "string" ? value.title : "Uten tittel";

  return {
    id: d.id,
    title,
    slug:
      typeof value.slug === "string" && value.slug.trim().length > 0
        ? value.slug
        : slugify(title),
    description:
      typeof value.description === "string" ? value.description : "",
    body: typeof value.body === "string" ? value.body : "",
    imageUrl: typeof value.imageUrl === "string" ? value.imageUrl : null,
    createdAt: toDate(value.createdAt as Timestamp | undefined),
    updatedAt: toDate(value.updatedAt as Timestamp | undefined),
  } satisfies MeloydaganNews;
}

function mapTipDoc(d: { id: string; data: () => DocumentData }) {
  const value = d.data();

  return {
    id: d.id,
    title: typeof value.title === "string" ? value.title : "Uten tittel",
    emoji: normalizeTipEmoji(value.emoji),
    linkUrl: typeof value.linkUrl === "string" ? value.linkUrl : "",
    createdAt: toDate(value.createdAt as Timestamp | undefined),
    updatedAt: toDate(value.updatedAt as Timestamp | undefined),
  } satisfies MeloydaganTip;
}

function mapGalleryDoc(d: { id: string; data: () => DocumentData }) {
  const value = d.data();

  return {
    id: d.id,
    title: typeof value.title === "string" ? value.title : "",
    imageUrl: typeof value.imageUrl === "string" ? value.imageUrl : "",
    createdAt: toDate(value.createdAt as Timestamp | undefined),
    updatedAt: toDate(value.updatedAt as Timestamp | undefined),
  } satisfies MeloydaganGalleryItem;
}

export function getMeloydaganLocationIconOption(
  iconKey: MeloydaganLocationIconKey,
) {
  return (
    meloydaganLocationIconOptions.find((option) => option.key === iconKey) ??
    meloydaganLocationIconOptions[0]
  );
}

export function getMeloydaganLocationIconMarkup(
  iconKey: MeloydaganLocationIconKey,
  color: string,
) {
  const shared = `stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"`;

  switch (iconKey) {
    case "music":
      return `
        <path d="M17 6v9.5a2.6 2.6 0 1 1-1.8-2.48V9.5l8-2V14a2.6 2.6 0 1 1-1.8-2.48V5.3L17 6Z" fill="${color}" />
      `;
    case "food":
      return `
    <g transform="translate(3 4) scale(0.21)">
      <path
        d="M29.03,100.46l20.79-25.21l9.51,12.13L41,110.69C33.98,119.61,20.99,110.21,29.03,100.46L29.03,100.46z M53.31,43.05
        c1.98-6.46,1.07-11.98-6.37-20.18L28.76,1c-2.58-3.03-8.66,1.42-6.12,5.09L37.18,24c2.75,3.34-2.36,7.76-5.2,4.32L16.94,9.8
        c-2.8-3.21-8.59,1.03-5.66,4.7c4.24,5.1,10.8,13.43,15.04,18.53c2.94,2.99-1.53,7.42-4.43,3.69L6.96,18.32
        c-2.19-2.38-5.77-0.9-6.72,1.88c-1.02,2.97,1.49,5.14,3.2,7.34L20.1,49.06c5.17,5.99,10.95,9.54,17.67,7.53
        c1.03-0.31,2.29-0.94,3.64-1.77l44.76,57.78c2.41,3.11,7.06,3.44,10.08,0.93l0.69-0.57c3.4-2.83,3.95-8,1.04-11.34L50.58,47.16
        C51.96,45.62,52.97,44.16,53.31,43.05L53.31,43.05z M65.98,55.65l7.37-8.94C63.87,23.21,99-8.11,116.03,6.29
        C136.72,23.8,105.97,66,84.36,55.57l-8.73,11.09L65.98,55.65L65.98,55.65z"
        fill="${color}"
      />
    </g>
  `;

    case "people":
      return `
        <circle cx="11" cy="10" r="2.8" fill="${color}" />
        <circle cx="20" cy="9" r="3.3" fill="${color}" opacity="0.85" />
        <path d="M6.5 20c.9-3 3.2-4.7 6.1-4.7s5.1 1.7 6 4.7" ${shared} />
        <path d="M15.5 20c.8-2.8 3-4.4 5.8-4.4 2.2 0 4 .8 5.2 2.5" ${shared} />
      `;
    case "boat":
      return `
        <path d="M14 6v6" ${shared} />
        <path d="M14 6l6 3.2-6 1.2" fill="${color}" opacity="0.9" />
        <path d="M6 17h17l-2.5 4H9Z" fill="${color}" opacity="0.18" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" />
        <path d="M5 22c1.8 1.2 3.6 1.2 5.4 0s3.6-1.2 5.4 0 3.6 1.2 5.4 0 3.6-1.2 5.4 0" ${shared} />
      `;
    case "fire":
      return `
        <path d="M17.2 6.2c.7 3.1-1.8 4.3-1.2 6.5.4 1.2 1.4 1.8 2.4 2.6 1.7 1.2 2.5 2.6 2.5 4.4a5.9 5.9 0 1 1-11.8 0c0-3.7 2.4-5.6 4.8-7.8 1.3-1.2 2.3-2.5 3.3-5.7Z" fill="${color}" />
        <path d="M15.6 15.2c.3 1.4-.9 2-.6 3 .2.6.6.9 1.1 1.3.8.6 1.2 1.3 1.2 2.2a2.8 2.8 0 0 1-5.6 0c0-1.7 1-2.8 2.2-3.9.6-.6 1.2-1.3 1.7-2.6Z" fill="#fff" opacity="0.82" />
      `;
    case "market":
      return `
        <path d="M7 10h18" ${shared} />
        <path d="M8 10l2-4h12l2 4" fill="${color}" opacity="0.18" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" />
        <path d="M9 10v10h14V10" ${shared} />
        <path d="M12 20v-5h4v5" ${shared} />
        <path d="M18 14h3" ${shared} />
      `;
    case "parking":
      return `
    <g transform="translate(4 4) scale(0.023)">
      <path
        d="M512 102.4c-226.2016 0-409.6 183.38816-409.6 409.6 0 226.24256 183.3984 409.6 409.6 409.6 226.23232 0 409.6-183.35744 409.6-409.6 0-226.21184-183.36768-409.6-409.6-409.6z m0 750.94016c-188.52864 0-341.32992-152.80128-341.32992-341.34016 0-188.5184 152.80128-341.32992 341.32992-341.32992S853.32992 323.4816 853.32992 512c0 188.53888-152.80128 341.34016-341.32992 341.34016z"
        fill="${color}"
      />
      <path
        d="M546.12992 307.2H409.6v409.6h68.27008V580.25984h68.25984c75.39712 0 136.54016-61.12256 136.54016-136.52992C682.67008 368.3328 621.52704 307.2 546.12992 307.2z m0 204.8h-68.25984V375.47008h68.25984a68.27008 68.27008 0 0 1 0 136.52992z"
        fill="${color}"
      />
    </g>
  `;

    case "star":
    default:
      return `
        <path d="M16 6.3 18.7 12l6.3.9-4.6 4.4 1.1 6.2-5.5-3-5.5 3 1.1-6.2-4.6-4.4 6.3-.9Z" fill="${color}" />
      `;
  }
}

export function getMeloydaganLocationIconSvg(
  iconKey: MeloydaganLocationIconKey,
  color: string,
) {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
      ${getMeloydaganLocationIconMarkup(iconKey, color)}
    </svg>
  `;
}

export function getMeloydaganLocationIconDataUrl(
  iconKey: MeloydaganLocationIconKey,
  color: string,
) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
    getMeloydaganLocationIconSvg(iconKey, color),
  )}`;
}

export function getMeloydaganLocationVisualUrl(
  location: Pick<MeloydaganLocation, "iconKey" | "iconColor" | "iconImageUrl">,
) {
  return (
    location.iconImageUrl ??
    getMeloydaganLocationIconDataUrl(location.iconKey, location.iconColor)
  );
}

export function subscribeMeloydaganOverview(
  cb: (overview: MeloydaganOverview) => void,
): Unsubscribe {
  return onSnapshot(doc(db, OVERVIEW_COLLECTION, OVERVIEW_DOC_ID), (snapshot) => {
    cb(mapOverviewDoc(snapshot.data()));
  });
}

export function subscribeMeloydaganMapArea(
  cb: (mapArea: MeloydaganMapArea) => void,
): Unsubscribe {
  return onSnapshot(doc(db, MAP_AREA_COLLECTION, MAP_AREA_DOC_ID), (snapshot) => {
    cb(mapMapAreaDoc(snapshot.data()));
  });
}

export async function saveMeloydaganOverview(
  input: Pick<
    MeloydaganOverview,
    | "title"
    | "description"
    | "contactInfo"
    | "accordionTickets"
    | "accordionCamp"
    | "accordionServing"
    | "accordionTransport"
  >,
): Promise<void> {
  const user = requireEditor(
    "Du må være innlogget for å oppdatere Meløydagan.",
  );

  await setDoc(
    doc(db, OVERVIEW_COLLECTION, OVERVIEW_DOC_ID),
    {
      title: input.title.trim(),
      description: input.description.trim(),
      contactInfo: (input.contactInfo ?? "").trim(),
      accordionTickets: (input.accordionTickets ?? "").trim(),
      accordionCamp: (input.accordionCamp ?? "").trim(),
      accordionServing: (input.accordionServing ?? "").trim(),
      accordionTransport: (input.accordionTransport ?? "").trim(),
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    },
    { merge: true },
  );
}

export async function saveMeloydaganMapArea(
  input: Pick<MeloydaganMapArea, "points" | "fillColor">,
): Promise<void> {
  requireEditor("Du må være innlogget for å oppdatere kartområdet.");

  await setDoc(
    doc(db, MAP_AREA_COLLECTION, MAP_AREA_DOC_ID),
    {
      points: input.points,
      fillColor: input.fillColor,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export function subscribeMeloydaganLocations(
  cb: (items: MeloydaganLocation[]) => void,
): Unsubscribe {
  const q = query(collection(db, LOCATIONS_COLLECTION), orderBy("title", "asc"));

  return onSnapshot(q, (snapshot) => {
    cb(snapshot.docs.map((d) => mapLocationDoc(d)));
  });
}

export async function createMeloydaganLocation(
  input: MeloydaganLocationInput,
): Promise<void> {
  const user = requireEditor("Du må være innlogget for å legge til steder.");
  const [iconImageData, routePolyline] = await Promise.all([
    resolveLocationIconImageData(user.uid, input),
    resolveLocationRoutePolyline(input),
  ]);

  await addDoc(collection(db, LOCATIONS_COLLECTION), {
    title: input.title.trim(),
    description: input.description.trim(),
    lat: input.lat,
    lng: input.lng,
    routeStartLat: input.routeStartLat ?? null,
    routeStartLng: input.routeStartLng ?? null,
    routePolyline,
    iconKey: input.iconKey,
    iconColor: input.iconColor,
    iconImageUrl: iconImageData.iconImageUrl,
    iconImageWidth: iconImageData.iconImageWidth,
    iconImageHeight: iconImageData.iconImageHeight,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateMeloydaganLocation(
  id: string,
  input: MeloydaganLocationInput,
): Promise<void> {
  const user = requireEditor("Du må være innlogget for å redigere steder.");
  const [iconImageData, routePolyline] = await Promise.all([
    resolveLocationIconImageData(user.uid, input),
    resolveLocationRoutePolyline(input),
  ]);

  await updateDoc(doc(db, LOCATIONS_COLLECTION, id), {
    title: input.title.trim(),
    description: input.description.trim(),
    lat: input.lat,
    lng: input.lng,
    routeStartLat: input.routeStartLat ?? null,
    routeStartLng: input.routeStartLng ?? null,
    routePolyline,
    iconKey: input.iconKey,
    iconColor: input.iconColor,
    iconImageUrl: iconImageData.iconImageUrl,
    iconImageWidth: iconImageData.iconImageWidth,
    iconImageHeight: iconImageData.iconImageHeight,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMeloydaganLocation(id: string): Promise<void> {
  requireEditor("Du må være innlogget for å slette steder.");
  await deleteDoc(doc(db, LOCATIONS_COLLECTION, id));
}

async function uploadLocationIconImage(uid: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Kartikonet må være et bilde.");
  }

  const safeName = file.name.replace(/\s+/g, "_");
  const storageRef = ref(
    storage,
    `meloydaganIcons/${uid}/${Date.now().toString()}_${safeName}`,
  );

  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type,
  });

  return getDownloadURL(snapshot.ref);
}

async function uploadNewsImage(uid: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Nyhetsbildet må være et bilde.");
  }

  const safeName = file.name.replace(/\s+/g, "_");
  const storageRef = ref(
    storage,
    `meloydaganNews/${uid}/${Date.now().toString()}_${safeName}`,
  );

  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type,
  });

  return getDownloadURL(snapshot.ref);
}

async function uploadEventImage(uid: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Programbildet må være et bilde.");
  }

  const safeName = file.name.replace(/\s+/g, "_");
  const storageRef = ref(
    storage,
    `meloydaganProgram/${uid}/${Date.now().toString()}_${safeName}`,
  );

  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type,
  });

  return getDownloadURL(snapshot.ref);
}

async function uploadGalleryImage(uid: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Galleribildet må være et bilde.");
  }

  const safeName = file.name.replace(/\s+/g, "_");
  const storageRef = ref(
    storage,
    `meloydaganGallery/${uid}/${Date.now().toString()}_${safeName}`,
  );

  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type,
  });

  return getDownloadURL(snapshot.ref);
}

function getImageDimensionsFromBlob(blob: Blob): Promise<{
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const image = new Image();

    image.onload = () => {
      resolve({
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
      URL.revokeObjectURL(objectUrl);
    };

    image.onerror = () => {
      reject(new Error("Kunne ikke lese ikonets størrelse."));
      URL.revokeObjectURL(objectUrl);
    };

    image.src = objectUrl;
  });
}

async function getImageDimensionsFromUrl(url: string): Promise<{
  width: number;
  height: number;
} | null> {
  return new Promise((resolve) => {
    const image = new Image();

    image.onload = () => {
      resolve({
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
    };

    image.onerror = () => resolve(null);
    image.src = url;
  });
}

async function resolveLocationRoutePolyline(
  input: Pick<
    MeloydaganLocationInput,
    "lat" | "lng" | "routeStartLat" | "routeStartLng"
  >,
): Promise<string | null> {
  if (
    typeof input.routeStartLat !== "number" ||
    typeof input.routeStartLng !== "number"
  ) {
    return null;
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY må være satt for å lagre kjøreruten.",
    );
  }

  const response = await fetch(
    "https://routes.googleapis.com/directions/v2:computeRoutes",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "routes.polyline.encodedPolyline",
      },
      body: JSON.stringify({
        origin: {
          location: {
            latLng: {
              latitude: input.routeStartLat,
              longitude: input.routeStartLng,
            },
          },
        },
        destination: {
          location: {
            latLng: {
              latitude: input.lat,
              longitude: input.lng,
            },
          },
        },
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_AWARE",
        computeAlternativeRoutes: false,
        polylineQuality: "HIGH_QUALITY",
        polylineEncoding: "ENCODED_POLYLINE",
      }),
    },
  );

  if (!response.ok) {
    throw new Error("Kunne ikke lagre kjøreruten fra Google Maps.");
  }

  const payload = (await response.json()) as {
    routes?: Array<{
      polyline?: {
        encodedPolyline?: string;
      };
    }>;
  };

  const encodedPolyline = payload.routes?.[0]?.polyline?.encodedPolyline;
  if (!encodedPolyline) {
    throw new Error("Google Maps returnerte ingen lagringsbar kjørerute.");
  }

  return encodedPolyline;
}

async function resolveLocationIconImageData(
  uid: string,
  input: MeloydaganLocationInput,
): Promise<{
  iconImageUrl: string | null;
  iconImageWidth: number | null;
  iconImageHeight: number | null;
}> {
  if (input.iconImageFile) {
    const [{ width, height }, iconImageUrl] = await Promise.all([
      getImageDimensionsFromBlob(input.iconImageFile),
      uploadLocationIconImage(uid, input.iconImageFile),
    ]);

    return {
      iconImageUrl,
      iconImageWidth: width,
      iconImageHeight: height,
    };
  }

  if (input.removeIconImage) {
    return {
      iconImageUrl: null,
      iconImageWidth: null,
      iconImageHeight: null,
    };
  }

  if (!input.iconImageUrl) {
    return {
      iconImageUrl: null,
      iconImageWidth: null,
      iconImageHeight: null,
    };
  }

  if (
    typeof input.iconImageWidth === "number" &&
    input.iconImageWidth > 0 &&
    typeof input.iconImageHeight === "number" &&
    input.iconImageHeight > 0
  ) {
    return {
      iconImageUrl: input.iconImageUrl,
      iconImageWidth: input.iconImageWidth,
      iconImageHeight: input.iconImageHeight,
    };
  }

  const dimensions = await getImageDimensionsFromUrl(input.iconImageUrl);

  return {
    iconImageUrl: input.iconImageUrl,
    iconImageWidth: dimensions?.width ?? null,
    iconImageHeight: dimensions?.height ?? null,
  };
}

async function resolveNewsImageData(
  uid: string,
  input: MeloydaganNewsInput,
): Promise<string | null> {
  if (input.imageFile) {
    return uploadNewsImage(uid, input.imageFile);
  }

  if (input.removeImage) {
    return null;
  }

  return input.imageUrl ?? null;
}

async function resolveEventImageData(
  uid: string,
  input: MeloydaganEventInput,
): Promise<string | null> {
  if (input.imageFile) {
    return uploadEventImage(uid, input.imageFile);
  }

  if (input.removeImage) {
    return null;
  }

  return input.imageUrl ?? null;
}

async function resolveGalleryImageData(
  uid: string,
  input: MeloydaganGalleryItemInput,
): Promise<string | null> {
  if (input.imageFile) {
    return uploadGalleryImage(uid, input.imageFile);
  }

  if (input.removeImage) {
    return null;
  }

  return input.imageUrl ?? null;
}

export function subscribeMeloydaganEventTypes(
  cb: (items: MeloydaganEventType[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, EVENT_TYPES_COLLECTION),
    orderBy("name", "asc"),
  );

  return onSnapshot(q, (snapshot) => {
    cb(snapshot.docs.map((d) => mapEventTypeDoc(d)));
  });
}

export async function createMeloydaganEventType(
  input: MeloydaganEventTypeInput,
): Promise<void> {
  requireEditor("Du må være innlogget for å lage eventtyper.");

  await addDoc(collection(db, EVENT_TYPES_COLLECTION), {
    ...input,
    name: input.name.trim(),
    description: input.description.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateMeloydaganEventType(
  id: string,
  input: MeloydaganEventTypeInput,
): Promise<void> {
  requireEditor("Du må være innlogget for å redigere eventtyper.");

  await updateDoc(doc(db, EVENT_TYPES_COLLECTION, id), {
    ...input,
    name: input.name.trim(),
    description: input.description.trim(),
    iconKey: deleteField(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMeloydaganEventType(id: string): Promise<void> {
  requireEditor("Du må være innlogget for å slette eventtyper.");
  await deleteDoc(doc(db, EVENT_TYPES_COLLECTION, id));
}

export function subscribeMeloydaganEvents(
  cb: (items: MeloydaganEvent[]) => void,
): Unsubscribe {
  const q = query(collection(db, EVENTS_COLLECTION), orderBy("sortKey", "asc"));

  return onSnapshot(q, (snapshot) => {
    cb(snapshot.docs.map((d) => mapEventDoc(d)));
  });
}

export async function createMeloydaganEvent(
  input: MeloydaganEventInput,
): Promise<void> {
  const user = requireEditor("Du må være innlogget for å legge til programposter.");
  const imageUrl = await resolveEventImageData(user.uid, input);
  const spotifyEmbedUrl = normalizeSpotifyEmbedUrl(input.spotifyEmbedUrl);
  const slug = slugify(input.title);

  await addDoc(collection(db, EVENTS_COLLECTION), {
    slug,
    title: input.title.trim(),
    description: input.description.trim(),
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    eventTypeId: input.eventTypeId,
    locationId: input.locationId,
    venueLabel: input.venueLabel.trim(),
    sortKey: buildEventSortKey(input),
    imageUrl,
    spotifyEmbedUrl,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateMeloydaganEvent(
  id: string,
  input: MeloydaganEventInput,
): Promise<void> {
  const user = requireEditor("Du må være innlogget for å redigere programposter.");
  const imageUrl = await resolveEventImageData(user.uid, input);
  const spotifyEmbedUrl = normalizeSpotifyEmbedUrl(input.spotifyEmbedUrl);
  const slug = slugify(input.title);

  await updateDoc(doc(db, EVENTS_COLLECTION, id), {
    slug,
    title: input.title.trim(),
    description: input.description.trim(),
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    eventTypeId: input.eventTypeId,
    locationId: input.locationId,
    venueLabel: input.venueLabel.trim(),
    sortKey: buildEventSortKey(input),
    imageUrl,
    spotifyEmbedUrl,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMeloydaganEvent(id: string): Promise<void> {
  requireEditor("Du må være innlogget for å slette programposter.");
  await deleteDoc(doc(db, EVENTS_COLLECTION, id));
}

export function subscribeMeloydaganNews(
  cb: (items: MeloydaganNews[]) => void,
): Unsubscribe {
  const q = query(collection(db, NEWS_COLLECTION), orderBy("createdAt", "desc"));

  return onSnapshot(q, (snapshot) => {
    cb(snapshot.docs.map((d) => mapNewsDoc(d)));
  });
}

export function subscribeMeloydaganEventBySlug(
  slug: string,
  cb: (item: MeloydaganEvent | null) => void,
): Unsubscribe {
  const directQuery = query(
    collection(db, EVENTS_COLLECTION),
    where("slug", "==", slug),
    limit(1),
  );

  let fallbackUnsubscribe: Unsubscribe | null = null;

  const directUnsubscribe = onSnapshot(directQuery, (snapshot) => {
    const docSnapshot = snapshot.docs[0];

    if (docSnapshot) {
      fallbackUnsubscribe?.();
      fallbackUnsubscribe = null;
      cb(mapEventDoc(docSnapshot));
      return;
    }

    fallbackUnsubscribe?.();
    fallbackUnsubscribe = onSnapshot(
      query(collection(db, EVENTS_COLLECTION), orderBy("sortKey", "asc")),
      (fallbackSnapshot) => {
        const fallbackDoc = fallbackSnapshot.docs.find((eventDoc) => {
          const event = mapEventDoc(eventDoc);
          return event.slug === slug;
        });

        cb(fallbackDoc ? mapEventDoc(fallbackDoc) : null);
      },
    );
  });

  return () => {
    directUnsubscribe();
    fallbackUnsubscribe?.();
  };
}

export function subscribeMeloydaganTips(
  cb: (items: MeloydaganTip[]) => void,
): Unsubscribe {
  const q = query(collection(db, TIPS_COLLECTION), orderBy("createdAt", "asc"));

  return onSnapshot(q, (snapshot) => {
    cb(snapshot.docs.map((d) => mapTipDoc(d)));
  });
}

export function subscribeMeloydaganGallery(
  cb: (items: MeloydaganGalleryItem[]) => void,
): Unsubscribe {
  const q = query(collection(db, GALLERY_COLLECTION), orderBy("createdAt", "desc"));

  return onSnapshot(q, (snapshot) => {
    cb(
      snapshot.docs
        .map((d) => mapGalleryDoc(d))
        .filter((item) => item.imageUrl.length > 0),
    );
  });
}

export async function createMeloydaganNews(
  input: MeloydaganNewsInput,
): Promise<void> {
  const user = requireEditor("Du må være innlogget for å legge til nyheter.");
  const imageUrl = await resolveNewsImageData(user.uid, input);
  const title = input.title.trim();

  await addDoc(collection(db, NEWS_COLLECTION), {
    title,
    slug: slugify(title),
    description: input.description.trim(),
    body: input.body.trim(),
    imageUrl,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateMeloydaganNews(
  id: string,
  input: MeloydaganNewsInput,
): Promise<void> {
  const user = requireEditor("Du må være innlogget for å redigere nyheter.");
  const imageUrl = await resolveNewsImageData(user.uid, input);
  const title = input.title.trim();

  await updateDoc(doc(db, NEWS_COLLECTION, id), {
    title,
    slug: slugify(title),
    description: input.description.trim(),
    body: input.body.trim(),
    imageUrl,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMeloydaganNews(id: string): Promise<void> {
  requireEditor("Du må være innlogget for å slette nyheter.");
  await deleteDoc(doc(db, NEWS_COLLECTION, id));
}

export async function createMeloydaganTip(
  input: MeloydaganTipInput,
): Promise<void> {
  requireEditor("Du må være innlogget for å legge til tips.");

  await addDoc(collection(db, TIPS_COLLECTION), {
    title: input.title.trim(),
    emoji: input.emoji,
    linkUrl: input.linkUrl.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateMeloydaganTip(
  id: string,
  input: MeloydaganTipInput,
): Promise<void> {
  requireEditor("Du må være innlogget for å redigere tips.");

  await updateDoc(doc(db, TIPS_COLLECTION, id), {
    title: input.title.trim(),
    emoji: input.emoji,
    linkUrl: input.linkUrl.trim(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMeloydaganTip(id: string): Promise<void> {
  requireEditor("Du må være innlogget for å slette tips.");
  await deleteDoc(doc(db, TIPS_COLLECTION, id));
}

export async function createMeloydaganGalleryItem(
  input: MeloydaganGalleryItemInput,
): Promise<void> {
  const user = requireEditor("Du må være innlogget for å legge til bilder i galleriet.");
  const imageUrl = await resolveGalleryImageData(user.uid, input);

  if (!imageUrl) {
    throw new Error("Du må velge et bilde til galleriet.");
  }

  await addDoc(collection(db, GALLERY_COLLECTION), {
    title: input.title.trim(),
    imageUrl,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateMeloydaganGalleryItem(
  id: string,
  input: MeloydaganGalleryItemInput,
): Promise<void> {
  const user = requireEditor("Du må være innlogget for å redigere galleriet.");
  const imageUrl = await resolveGalleryImageData(user.uid, input);

  if (!imageUrl) {
    throw new Error("Du må velge et bilde til galleriet.");
  }

  await updateDoc(doc(db, GALLERY_COLLECTION, id), {
    title: input.title.trim(),
    imageUrl,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMeloydaganGalleryItem(id: string): Promise<void> {
  requireEditor("Du må være innlogget for å slette bilder fra galleriet.");
  await deleteDoc(doc(db, GALLERY_COLLECTION, id));
}

export function subscribeMeloydaganNewsBySlug(
  slug: string,
  cb: (item: MeloydaganNews | null) => void,
): Unsubscribe {
  const normalizedSlug = slug.trim();
  const q = query(collection(db, NEWS_COLLECTION), orderBy("createdAt", "desc"));

  return onSnapshot(q, (snapshot) => {
    const match =
      snapshot.docs
        .map((docSnapshot) => mapNewsDoc(docSnapshot))
        .find((item) => item.slug === normalizedSlug) ?? null;

    cb(match);
  });
}

export async function getMeloydaganNewsBySlug(
  slug: string,
): Promise<MeloydaganNews | null> {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) return null;

  const q = query(collection(db, NEWS_COLLECTION), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  return (
    snapshot.docs
      .map((docSnapshot) => mapNewsDoc(docSnapshot))
      .find((item) => item.slug === normalizedSlug) ?? null
  );
}

export function subscribeMeloydaganEditorStatus(
  uid: string,
  cb: (isEditor: boolean) => void,
): Unsubscribe {
  return onSnapshot(doc(db, EDITORS_COLLECTION, uid), (snapshot) => {
    cb(snapshot.exists());
  });
}
