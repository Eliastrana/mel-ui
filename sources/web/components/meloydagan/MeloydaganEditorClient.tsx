"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import ConfirmActionModal from "@/components/ui/ConfirmActionModal";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  createMeloydaganEvent,
  createMeloydaganEventType,
  createMeloydaganGalleryItem,
  createMeloydaganLocation,
  createMeloydaganNews,
  createMeloydaganTip,
  deleteMeloydaganEvent,
  deleteMeloydaganEventType,
  deleteMeloydaganGalleryItem,
  deleteMeloydaganLocation,
  deleteMeloydaganNews,
  deleteMeloydaganTip,
  getMeloydaganLocationVisualUrl,
  meloydaganColorPresets,
  meloydaganEventEmojiOptions,
  meloydaganLocationIconOptions,
  meloydaganOverviewAccordionDefaults,
  meloydaganTipEmojiOptions,
  saveMeloydaganOverview,
  saveMeloydaganMapArea,
  subscribeMeloydaganEditorStatus,
  subscribeMeloydaganEventTypes,
  subscribeMeloydaganEvents,
  subscribeMeloydaganGallery,
  subscribeMeloydaganLocations,
  subscribeMeloydaganMapArea,
  subscribeMeloydaganNews,
  subscribeMeloydaganTips,
  subscribeMeloydaganOverview,
  updateMeloydaganEvent,
  updateMeloydaganEventType,
  updateMeloydaganGalleryItem,
  updateMeloydaganLocation,
  updateMeloydaganNews,
  updateMeloydaganTip,
  type MeloydaganEventEmoji,
  type MeloydaganEvent,
  type MeloydaganEventInput,
  type MeloydaganEventType,
  type MeloydaganEventTypeInput,
  type MeloydaganGalleryItem,
  type MeloydaganGalleryItemInput,
  type MeloydaganLocationIconKey,
  type MeloydaganLocation,
  type MeloydaganLocationInput,
  type MeloydaganMapArea,
  type MeloydaganNews,
  type MeloydaganNewsInput,
  type MeloydaganOverview,
  type MeloydaganTip,
  type MeloydaganTipEmoji,
  type MeloydaganTipInput,
} from "@/lib/meloydagan";

type DeleteTarget =
  | { kind: "location"; id: string; label: string }
  | { kind: "eventType"; id: string; label: string }
  | { kind: "event"; id: string; label: string }
  | { kind: "news"; id: string; label: string }
  | { kind: "tip"; id: string; label: string }
  | { kind: "gallery"; id: string; label: string }
  | null;

type LocationFormState = {
  title: string;
  description: string;
  lat: string;
  lng: string;
  routeStartLat: string;
  routeStartLng: string;
  iconKey: MeloydaganLocationIconKey;
  iconColor: string;
  iconImageFile: File | null;
  iconImageUrl: string | null;
  iconImageWidth: number | null;
  iconImageHeight: number | null;
  removeIconImage: boolean;
};

type EventTypeFormState = {
  name: string;
  description: string;
  emoji: MeloydaganEventEmoji;
  color: string;
};

type EventFormState = {
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  eventTypeId: string;
  locationId: string;
  venueLabel: string;
  spotifyEmbedUrl: string;
  imageFile: File | null;
  imageUrl: string | null;
  removeImage: boolean;
};

type NewsFormState = {
  title: string;
  description: string;
  body: string;
  imageFile: File | null;
  imageUrl: string | null;
  removeImage: boolean;
};

type TipFormState = {
  title: string;
  emoji: MeloydaganTipEmoji;
  linkUrl: string;
};

type GalleryFormState = {
  title: string;
  imageFile: File | null;
  imageUrl: string | null;
  removeImage: boolean;
};

type MapAreaFormState = {
  pointsText: string;
  fillColor: string;
};

const DEFAULT_LOCATION_FORM: LocationFormState = {
  title: "",
  description: "",
  lat: "66.82816",
  lng: "13.40421",
  routeStartLat: "",
  routeStartLng: "",
  iconKey: meloydaganLocationIconOptions[0].key,
  iconColor: meloydaganColorPresets[0],
  iconImageFile: null,
  iconImageUrl: null,
  iconImageWidth: null,
  iconImageHeight: null,
  removeIconImage: false,
};

const DEFAULT_EVENT_TYPE_FORM: EventTypeFormState = {
  name: "",
  description: "",
  emoji: meloydaganEventEmojiOptions[0],
  color: meloydaganColorPresets[1],
};

const DEFAULT_EVENT_FORM: EventFormState = {
  title: "",
  description: "",
  date: "",
  startTime: "",
  endTime: "",
  eventTypeId: "",
  locationId: "",
  venueLabel: "",
  spotifyEmbedUrl: "",
  imageFile: null,
  imageUrl: null,
  removeImage: false,
};

const DEFAULT_NEWS_FORM: NewsFormState = {
  title: "",
  description: "",
  body: "",
  imageFile: null,
  imageUrl: null,
  removeImage: false,
};

const DEFAULT_TIP_FORM: TipFormState = {
  title: "",
  emoji: meloydaganTipEmojiOptions[0],
  linkUrl: "",
};

const DEFAULT_GALLERY_FORM: GalleryFormState = {
  title: "",
  imageFile: null,
  imageUrl: null,
  removeImage: false,
};

const DEFAULT_MAP_AREA_FORM: MapAreaFormState = {
  pointsText: "",
  fillColor: meloydaganColorPresets[1],
};

function formatMapAreaPoints(
  points: MeloydaganMapArea["points"],
) {
  return points.map((point) => `${point.lat}, ${point.lng}`).join("\n");
}

function parseMapAreaPoints(value: string): MeloydaganMapArea["points"] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [latValue, lngValue] = line.split(",").map((part) => part.trim());
      const lat = Number(latValue);
      const lng = Number(lngValue);

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        throw new Error("Hver linje må være på formatet breddegrad,lengdegrad.");
      }

      return { lat, lng };
    });
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[2rem] border border-white/60 bg-white/75 p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/75">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-neutral-950 dark:text-neutral-50">
          {title}
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-neutral-600 dark:text-neutral-300">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
      {children}
    </label>
  );
}

function inputClassName() {
  return "mt-1 w-full rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-900 outline-none transition focus:border-[#023e7d] focus:ring-2 focus:ring-blue-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50 dark:focus:border-blue-400 dark:focus:ring-blue-950";
}

function textAreaClassName() {
  return `${inputClassName()} min-h-[120px] resize-y`;
}

function LocationIconPicker({
  value,
  onChange,
  color,
}: {
  value: MeloydaganLocationIconKey;
  onChange: (iconKey: MeloydaganLocationIconKey) => void;
  color: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {meloydaganLocationIconOptions.map((option) => {
        const selected = option.key === value;

        return (
          <button
            key={option.key}
            type="button"
            onClick={() => onChange(option.key)}
            className={`rounded-2xl border px-4 py-3 text-left transition-colors ${
              selected
                ? "border-[#023e7d] bg-blue-50 dark:border-blue-400 dark:bg-blue-950/30"
                : "border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${color}20` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getMeloydaganLocationVisualUrl({
                    iconKey: option.key,
                    iconColor: color,
                    iconImageUrl: null,
                  })}
                  alt=""
                  className="h-[22px] w-[22px] object-contain"
                />
              </span>
              <div>
                <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                  {option.label}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function EmojiPicker({
  value,
  onChange,
  color,
}: {
  value: MeloydaganEventEmoji;
  onChange: (emoji: MeloydaganEventEmoji) => void;
  color: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {meloydaganEventEmojiOptions.map((emoji) => {
        const selected = emoji === value;

        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onChange(emoji)}
            className={`rounded-2xl border px-4 py-3 text-center transition-colors ${
              selected
                ? "border-[#023e7d] bg-blue-50 dark:border-blue-400 dark:bg-blue-950/30"
                : "border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
            }`}
          >
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-2xl"
              style={{ backgroundColor: `${color}20` }}
            >
              {emoji}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function TipEmojiPicker({
  value,
  onChange,
}: {
  value: MeloydaganTipEmoji;
  onChange: (emoji: MeloydaganTipEmoji) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {meloydaganTipEmojiOptions.map((emoji) => {
        const selected = emoji === value;

        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onChange(emoji)}
            className={`rounded-2xl border px-4 py-3 text-center transition-colors ${
              selected
                ? "border-[#023e7d] bg-blue-50 dark:border-blue-400 dark:bg-blue-950/30"
                : "border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
            }`}
          >
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-100 text-3xl dark:bg-neutral-800">
              {emoji}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {meloydaganColorPresets.map((color) => {
        const selected = color === value;

        return (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            className={`h-10 w-10 rounded-full border-2 transition-transform ${
              selected
                ? "scale-110 border-neutral-950 dark:border-neutral-50"
                : "border-transparent"
            }`}
            style={{ backgroundColor: color }}
            aria-label={`Velg farge ${color}`}
          />
        );
      })}

      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-14 cursor-pointer rounded-xl border border-neutral-300 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-900"
        aria-label="Velg egendefinert farge"
      />
    </div>
  );
}

export default function MeloydaganEditorClient() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<MeloydaganOverview>({
    title: "Meløydagan",
    description: "Program, steder og oppdateringer for Meløydagan.",
  });
  const [mapArea, setMapArea] = useState<MeloydaganMapArea>({
    points: [],
    fillColor: meloydaganColorPresets[1],
  });
  const [locations, setLocations] = useState<MeloydaganLocation[]>([]);
  const [eventTypes, setEventTypes] = useState<MeloydaganEventType[]>([]);
  const [events, setEvents] = useState<MeloydaganEvent[]>([]);
  const [newsItems, setNewsItems] = useState<MeloydaganNews[]>([]);
  const [tips, setTips] = useState<MeloydaganTip[]>([]);
  const [galleryItems, setGalleryItems] = useState<MeloydaganGalleryItem[]>([]);
  const [isEditor, setIsEditor] = useState<boolean | null>(null);

  const [overviewTitle, setOverviewTitle] = useState("");
  const [overviewDescription, setOverviewDescription] = useState("");
  const [overviewContactInfo, setOverviewContactInfo] = useState("");
  const [overviewAccordionTickets, setOverviewAccordionTickets] = useState("");
  const [overviewAccordionCamp, setOverviewAccordionCamp] = useState("");
  const [overviewAccordionServing, setOverviewAccordionServing] = useState("");
  const [overviewAccordionTransport, setOverviewAccordionTransport] = useState("");
  const [overviewBusy, setOverviewBusy] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [mapAreaForm, setMapAreaForm] = useState<MapAreaFormState>(
    DEFAULT_MAP_AREA_FORM,
  );
  const [mapAreaBusy, setMapAreaBusy] = useState(false);
  const [mapAreaError, setMapAreaError] = useState<string | null>(null);

  const [locationForm, setLocationForm] =
    useState<LocationFormState>(DEFAULT_LOCATION_FORM);
  const [editingLocationId, setEditingLocationId] = useState<string | null>(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationIconPreviewUrl, setLocationIconPreviewUrl] = useState<string | null>(
    null,
  );

  const [eventTypeForm, setEventTypeForm] = useState<EventTypeFormState>(
    DEFAULT_EVENT_TYPE_FORM,
  );
  const [editingEventTypeId, setEditingEventTypeId] = useState<string | null>(
    null,
  );
  const [eventTypeBusy, setEventTypeBusy] = useState(false);
  const [eventTypeError, setEventTypeError] = useState<string | null>(null);

  const [eventForm, setEventForm] = useState<EventFormState>(DEFAULT_EVENT_FORM);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventBusy, setEventBusy] = useState(false);
  const [eventError, setEventError] = useState<string | null>(null);
  const [eventImagePreviewUrl, setEventImagePreviewUrl] = useState<string | null>(
    null,
  );

  const [newsForm, setNewsForm] = useState<NewsFormState>(DEFAULT_NEWS_FORM);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsBusy, setNewsBusy] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [newsImagePreviewUrl, setNewsImagePreviewUrl] = useState<string | null>(
    null,
  );
  const [tipForm, setTipForm] = useState<TipFormState>(DEFAULT_TIP_FORM);
  const [editingTipId, setEditingTipId] = useState<string | null>(null);
  const [tipBusy, setTipBusy] = useState(false);
  const [tipError, setTipError] = useState<string | null>(null);
  const [galleryForm, setGalleryForm] = useState<GalleryFormState>(
    DEFAULT_GALLERY_FORM,
  );
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [galleryImagePreviewUrl, setGalleryImagePreviewUrl] = useState<string | null>(
    null,
  );

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    const unsubscribers = [
      subscribeMeloydaganOverview(setOverview),
      subscribeMeloydaganMapArea(setMapArea),
      subscribeMeloydaganLocations(setLocations),
      subscribeMeloydaganEventTypes(setEventTypes),
      subscribeMeloydaganEvents(setEvents),
      subscribeMeloydaganNews(setNewsItems),
      subscribeMeloydaganTips(setTips),
      subscribeMeloydaganGallery(setGalleryItems),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, []);

  useEffect(() => {
    setOverviewTitle(overview.title);
    setOverviewDescription(overview.description);
    setOverviewContactInfo(overview.contactInfo ?? "");
    setOverviewAccordionTickets(
      overview.accordionTickets ?? meloydaganOverviewAccordionDefaults.tickets,
    );
    setOverviewAccordionCamp(
      overview.accordionCamp ?? meloydaganOverviewAccordionDefaults.camp,
    );
    setOverviewAccordionServing(
      overview.accordionServing ?? meloydaganOverviewAccordionDefaults.serving,
    );
    setOverviewAccordionTransport(
      overview.accordionTransport ??
        meloydaganOverviewAccordionDefaults.transport,
    );
  }, [
    overview.accordionCamp,
    overview.accordionServing,
    overview.accordionTickets,
    overview.accordionTransport,
    overview.contactInfo,
    overview.description,
    overview.title,
  ]);

  useEffect(() => {
    setMapAreaForm({
      pointsText: formatMapAreaPoints(mapArea.points),
      fillColor: mapArea.fillColor,
    });
  }, [mapArea]);

  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeMeloydaganEditorStatus(user.uid, setIsEditor);
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!locationForm.iconImageFile) {
      setLocationIconPreviewUrl(null);
      return;
    }

    const previewUrl = URL.createObjectURL(locationForm.iconImageFile);
    setLocationIconPreviewUrl(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [locationForm.iconImageFile]);

  useEffect(() => {
    if (!newsForm.imageFile) {
      setNewsImagePreviewUrl(null);
      return;
    }

    const previewUrl = URL.createObjectURL(newsForm.imageFile);
    setNewsImagePreviewUrl(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [newsForm.imageFile]);

  useEffect(() => {
    if (!eventForm.imageFile) {
      setEventImagePreviewUrl(null);
      return;
    }

    const previewUrl = URL.createObjectURL(eventForm.imageFile);
    setEventImagePreviewUrl(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [eventForm.imageFile]);

  useEffect(() => {
    if (!galleryForm.imageFile) {
      setGalleryImagePreviewUrl(null);
      return;
    }

    const previewUrl = URL.createObjectURL(galleryForm.imageFile);
    setGalleryImagePreviewUrl(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [galleryForm.imageFile]);

  const locationUsageCount = useMemo(() => {
    const usage = new Map<string, number>();

    events.forEach((event) => {
      if (!event.locationId) return;
      usage.set(event.locationId, (usage.get(event.locationId) ?? 0) + 1);
    });

    return usage;
  }, [events]);

  const eventTypeUsageCount = useMemo(() => {
    const usage = new Map<string, number>();

    events.forEach((event) => {
      if (!event.eventTypeId) return;
      usage.set(event.eventTypeId, (usage.get(event.eventTypeId) ?? 0) + 1);
    });

    return usage;
  }, [events]);

  const locationNameById = useMemo(
    () => new Map(locations.map((location) => [location.id, location.title])),
    [locations],
  );

  const eventTypeById = useMemo(
    () => new Map(eventTypes.map((eventType) => [eventType.id, eventType])),
    [eventTypes],
  );

  const locationIconDisplayUrl = locationForm.removeIconImage
    ? null
    : (locationIconPreviewUrl ?? locationForm.iconImageUrl ?? null);
  const newsImageDisplayUrl = newsForm.removeImage
    ? null
    : (newsImagePreviewUrl ?? newsForm.imageUrl ?? null);
  const eventImageDisplayUrl = eventForm.removeImage
    ? null
    : (eventImagePreviewUrl ?? eventForm.imageUrl ?? null);
  const galleryImageDisplayUrl = galleryForm.removeImage
    ? null
    : (galleryImagePreviewUrl ?? galleryForm.imageUrl ?? null);

  function resetLocationForm() {
    setLocationForm(DEFAULT_LOCATION_FORM);
    setEditingLocationId(null);
    setLocationError(null);
  }

  function resetEventTypeForm() {
    setEventTypeForm(DEFAULT_EVENT_TYPE_FORM);
    setEditingEventTypeId(null);
    setEventTypeError(null);
  }

  function resetEventForm() {
    setEventForm(DEFAULT_EVENT_FORM);
    setEditingEventId(null);
    setEventError(null);
  }

  function resetNewsForm() {
    setNewsForm(DEFAULT_NEWS_FORM);
    setEditingNewsId(null);
    setNewsError(null);
  }

  function resetTipForm() {
    setTipForm(DEFAULT_TIP_FORM);
    setEditingTipId(null);
    setTipError(null);
  }

  function resetGalleryForm() {
    setGalleryForm(DEFAULT_GALLERY_FORM);
    setEditingGalleryId(null);
    setGalleryError(null);
  }

  async function handleOverviewSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOverviewError(null);

    if (!overviewTitle.trim()) {
      setOverviewError("Tittel må fylles ut.");
      return;
    }

    if (!overviewDescription.trim()) {
      setOverviewError("Beskrivelse må fylles ut.");
      return;
    }

    try {
      setOverviewBusy(true);
      await saveMeloydaganOverview({
        title: overviewTitle,
        description: overviewDescription,
        contactInfo: overviewContactInfo,
        accordionTickets: overviewAccordionTickets,
        accordionCamp: overviewAccordionCamp,
        accordionServing: overviewAccordionServing,
        accordionTransport: overviewAccordionTransport,
      });
    } catch (error) {
      setOverviewError(
        error instanceof Error
          ? error.message
          : "Kunne ikke lagre beskrivelsen.",
      );
    } finally {
      setOverviewBusy(false);
    }
  }

  async function handleMapAreaSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMapAreaError(null);

    let points: MeloydaganMapArea["points"] = [];

    try {
      points = parseMapAreaPoints(mapAreaForm.pointsText);
    } catch (error) {
      setMapAreaError(
        error instanceof Error ? error.message : "Kunne ikke lese koordinatene.",
      );
      return;
    }

    if (points.length > 0 && points.length < 3) {
      setMapAreaError("Du må ha minst tre punkter for å lage et område.");
      return;
    }

    try {
      setMapAreaBusy(true);
      await saveMeloydaganMapArea({
        points,
        fillColor: mapAreaForm.fillColor,
      });
    } catch (error) {
      setMapAreaError(
        error instanceof Error
          ? error.message
          : "Kunne ikke lagre kartområdet.",
      );
    } finally {
      setMapAreaBusy(false);
    }
  }

  async function handleLocationSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocationError(null);

    if (!locationForm.title.trim()) {
      setLocationError("Stedsnavn må fylles ut.");
      return;
    }

    if (!locationForm.description.trim()) {
      setLocationError("Beskrivelse må fylles ut.");
      return;
    }

    const lat = Number(locationForm.lat);
    const lng = Number(locationForm.lng);
    const routeStartLat = locationForm.routeStartLat.trim()
      ? Number(locationForm.routeStartLat)
      : null;
    const routeStartLng = locationForm.routeStartLng.trim()
      ? Number(locationForm.routeStartLng)
      : null;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setLocationError("Breddegrad og lengdegrad må være gyldige tall.");
      return;
    }

    if (
      (routeStartLat !== null && !Number.isFinite(routeStartLat)) ||
      (routeStartLng !== null && !Number.isFinite(routeStartLng))
    ) {
      setLocationError("Rute-start må være gyldige koordinater.");
      return;
    }

    if (
      (routeStartLat === null) !== (routeStartLng === null)
    ) {
      setLocationError("Du må fylle ut både start-lat og start-lng for å vise rute.");
      return;
    }

    const payload: MeloydaganLocationInput = {
      title: locationForm.title.trim(),
      description: locationForm.description.trim(),
      lat,
      lng,
      routeStartLat,
      routeStartLng,
      iconKey: locationForm.iconKey,
      iconColor: locationForm.iconColor,
      iconImageFile: locationForm.iconImageFile,
      iconImageUrl: locationForm.iconImageUrl,
      iconImageWidth: locationForm.iconImageWidth,
      iconImageHeight: locationForm.iconImageHeight,
      removeIconImage: locationForm.removeIconImage,
    };

    try {
      setLocationBusy(true);
      if (editingLocationId) {
        await updateMeloydaganLocation(editingLocationId, payload);
      } else {
        await createMeloydaganLocation(payload);
      }
      resetLocationForm();
    } catch (error) {
      setLocationError(
        error instanceof Error ? error.message : "Kunne ikke lagre stedet.",
      );
    } finally {
      setLocationBusy(false);
    }
  }

  async function handleEventTypeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEventTypeError(null);

    if (!eventTypeForm.name.trim()) {
      setEventTypeError("Navn på eventtypen må fylles ut.");
      return;
    }

    const payload: MeloydaganEventTypeInput = {
      name: eventTypeForm.name.trim(),
      description: eventTypeForm.description.trim(),
      emoji: eventTypeForm.emoji,
      color: eventTypeForm.color,
    };

    try {
      setEventTypeBusy(true);
      if (editingEventTypeId) {
        await updateMeloydaganEventType(editingEventTypeId, payload);
      } else {
        await createMeloydaganEventType(payload);
      }
      resetEventTypeForm();
    } catch (error) {
      setEventTypeError(
        error instanceof Error
          ? error.message
          : "Kunne ikke lagre eventtypen.",
      );
    } finally {
      setEventTypeBusy(false);
    }
  }

  async function handleEventSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEventError(null);

    if (!eventForm.title.trim()) {
      setEventError("Tittel må fylles ut.");
      return;
    }

    if (!eventForm.date) {
      setEventError("Dato må fylles ut.");
      return;
    }

    if (!eventForm.startTime) {
      setEventError("Starttid må fylles ut.");
      return;
    }

    if (!eventForm.eventTypeId) {
      setEventError("Velg en eventtype.");
      return;
    }

    const payload: MeloydaganEventInput = {
      title: eventForm.title.trim(),
      description: eventForm.description.trim(),
      date: eventForm.date,
      startTime: eventForm.startTime,
      endTime: eventForm.endTime,
      eventTypeId: eventForm.eventTypeId,
      locationId: eventForm.locationId,
      venueLabel: eventForm.venueLabel.trim(),
      spotifyEmbedUrl: eventForm.spotifyEmbedUrl.trim(),
      imageFile: eventForm.imageFile,
      imageUrl: eventForm.imageUrl,
      removeImage: eventForm.removeImage,
    };

    try {
      setEventBusy(true);
      if (editingEventId) {
        await updateMeloydaganEvent(editingEventId, payload);
      } else {
        await createMeloydaganEvent(payload);
      }
      resetEventForm();
    } catch (error) {
      setEventError(
        error instanceof Error
          ? error.message
          : "Kunne ikke lagre programposten.",
      );
    } finally {
      setEventBusy(false);
    }
  }

  async function handleNewsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNewsError(null);

    if (!newsForm.title.trim()) {
      setNewsError("Tittel må fylles ut.");
      return;
    }

    if (!newsForm.description.trim()) {
      setNewsError("Kort beskrivelse må fylles ut.");
      return;
    }

    if (!newsForm.body.trim()) {
      setNewsError("Brødtekst må fylles ut.");
      return;
    }

    const payload: MeloydaganNewsInput = {
      title: newsForm.title.trim(),
      description: newsForm.description.trim(),
      body: newsForm.body.trim(),
      imageFile: newsForm.imageFile,
      imageUrl: newsForm.imageUrl,
      removeImage: newsForm.removeImage,
    };

    try {
      setNewsBusy(true);
      if (editingNewsId) {
        await updateMeloydaganNews(editingNewsId, payload);
      } else {
        await createMeloydaganNews(payload);
      }
      resetNewsForm();
    } catch (error) {
      setNewsError(
        error instanceof Error ? error.message : "Kunne ikke lagre nyheten.",
      );
    } finally {
      setNewsBusy(false);
    }
  }

  async function handleTipSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTipError(null);

    if (!tipForm.title.trim()) {
      setTipError("Tittel må fylles ut.");
      return;
    }

    if (!tipForm.linkUrl.trim()) {
      setTipError("Lenke må fylles ut.");
      return;
    }

    const payload: MeloydaganTipInput = {
      title: tipForm.title.trim(),
      emoji: tipForm.emoji,
      linkUrl: tipForm.linkUrl.trim(),
    };

    try {
      setTipBusy(true);
      if (editingTipId) {
        await updateMeloydaganTip(editingTipId, payload);
      } else {
        await createMeloydaganTip(payload);
      }
      resetTipForm();
    } catch (error) {
      setTipError(
        error instanceof Error ? error.message : "Kunne ikke lagre tipset.",
      );
    } finally {
      setTipBusy(false);
    }
  }

  async function handleGallerySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalleryError(null);

    const payload: MeloydaganGalleryItemInput = {
      title: galleryForm.title.trim(),
      imageFile: galleryForm.imageFile,
      imageUrl: galleryForm.imageUrl,
      removeImage: galleryForm.removeImage,
    };

    if (!payload.imageFile && !payload.imageUrl) {
      setGalleryError("Du må velge et bilde til galleriet.");
      return;
    }

    try {
      setGalleryBusy(true);
      if (editingGalleryId) {
        await updateMeloydaganGalleryItem(editingGalleryId, payload);
      } else {
        await createMeloydaganGalleryItem(payload);
      }
      resetGalleryForm();
    } catch (error) {
      setGalleryError(
        error instanceof Error ? error.message : "Kunne ikke lagre galleribildet.",
      );
    } finally {
      setGalleryBusy(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;

    try {
      setDeleteBusy(true);

      if (deleteTarget.kind === "location") {
        await deleteMeloydaganLocation(deleteTarget.id);
      } else if (deleteTarget.kind === "eventType") {
        await deleteMeloydaganEventType(deleteTarget.id);
      } else if (deleteTarget.kind === "news") {
        await deleteMeloydaganNews(deleteTarget.id);
      } else if (deleteTarget.kind === "tip") {
        await deleteMeloydaganTip(deleteTarget.id);
      } else if (deleteTarget.kind === "gallery") {
        await deleteMeloydaganGalleryItem(deleteTarget.id);
      } else {
        await deleteMeloydaganEvent(deleteTarget.id);
      }

      setDeleteTarget(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  if (isEditor === null) {
    return (
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-32 md:pt-40">
        <div className="rounded-[2rem] border border-white/60 bg-white/70 px-6 py-12 text-center text-sm text-neutral-500 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/70 dark:text-neutral-300">
          Sjekker tilgang...
        </div>
      </main>
    );
  }

  if (!isEditor) {
    return (
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-32 md:pt-40">
        <div className="rounded-[2rem] border border-white/60 bg-white/70 px-6 py-10 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/70">
          <p className="text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-neutral-400">
            Meløydagan
          </p>
          <h1 className="mt-3 text-4xl font-semibold text-neutral-950 dark:text-neutral-50">
            Du har ikke tilgang til å redigere
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-neutral-600 dark:text-neutral-300">
            Kun utvalgte brukere i <code>meloydaganEditors</code> kan opprette
            og endre innhold her.
          </p>
          <Link
            href="/meloydagan"
            className="mt-6 inline-flex rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99]"
          >
            Gå til offentlig side
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 pb-24 pt-32 md:pt-40">
      <section className="rounded-[2rem] border border-white/60 bg-white/70 px-6 py-8 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/70">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-neutral-400">
              Redigering
            </p>
            <h1 className="mt-3 text-4xl font-semibold text-neutral-950 md:text-5xl dark:text-neutral-50">
              Administrer Meløydagan
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-neutral-600 dark:text-neutral-300">
              Her kan du oppdatere topptekst, legge til steder på kartet, lage
              egne eventtyper og vedlikeholde hele programmet.
            </p>
          </div>

          <Link
            href="/stillefjerding"
            className="inline-flex items-center justify-center rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
          >
            Se offentlig side
          </Link>
        </div>
      </section>

      <SectionCard
        title="Tittel og beskrivelse"
        description="Dette er innholdet som vises øverst på /meloydagan."
      >
        {overviewError && (
          <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">
            {overviewError}
          </p>
        )}

        <form onSubmit={handleOverviewSubmit} className="grid gap-4">
          <div>
            <Label>Tittel</Label>
            <input
              type="text"
              value={overviewTitle}
              onChange={(event) => setOverviewTitle(event.target.value)}
              className={inputClassName()}
                placeholder="Meløydagan 2026"
            />
          </div>

          <div>
            <Label>Beskrivelse</Label>
            <textarea
              value={overviewDescription}
              onChange={(event) => setOverviewDescription(event.target.value)}
              className={textAreaClassName()}
              placeholder="Skriv en kort beskrivelse av arrangementet."
            />
          </div>

          <div>
            <Label>Kontaktinfo til spesialfooter</Label>
            <textarea
              value={overviewContactInfo}
              onChange={(event) => setOverviewContactInfo(event.target.value)}
              className={textAreaClassName()}
              placeholder={`Kontaktinfo:\nEmilie Solbakken/leder Ungt Fellesskap Meløy: 48 28 62 23\nIsak og Vebjørn: @Kystencowboys på Instagram`}
            />
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              URL-er, telefonnumre og Instagram-handles blir automatisk klikkbare i footeren på Stillefjerding-siden.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Accordion: Billetter</Label>
              <textarea
                value={overviewAccordionTickets}
                onChange={(event) => setOverviewAccordionTickets(event.target.value)}
                className={textAreaClassName()}
                placeholder={meloydaganOverviewAccordionDefaults.tickets}
              />
            </div>

            <div>
              <Label>Accordion: Camp</Label>
              <textarea
                value={overviewAccordionCamp}
                onChange={(event) => setOverviewAccordionCamp(event.target.value)}
                className={textAreaClassName()}
                placeholder={meloydaganOverviewAccordionDefaults.camp}
              />
            </div>

            <div>
              <Label>Accordion: Servering</Label>
              <textarea
                value={overviewAccordionServing}
                onChange={(event) => setOverviewAccordionServing(event.target.value)}
                className={textAreaClassName()}
                placeholder={meloydaganOverviewAccordionDefaults.serving}
              />
            </div>

            <div>
              <Label>Accordion: Transport</Label>
              <textarea
                value={overviewAccordionTransport}
                onChange={(event) => setOverviewAccordionTransport(event.target.value)}
                className={textAreaClassName()}
                placeholder={meloydaganOverviewAccordionDefaults.transport}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={overviewBusy}
              className="rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {overviewBusy ? "Lagrer..." : "Lagre topptekst"}
            </button>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Farget område på kartet"
        description="Legg inn ett stort område som markeres med én farge. Skriv ett punkt per linje i formatet breddegrad,lengdegrad."
      >
        {mapAreaError && (
          <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">
            {mapAreaError}
          </p>
        )}

        <form onSubmit={handleMapAreaSubmit} className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-start">
            <div>
              <Label>Koordinater</Label>
              <textarea
                value={mapAreaForm.pointsText}
                onChange={(event) =>
                  setMapAreaForm((current) => ({
                    ...current,
                    pointsText: event.target.value,
                  }))
                }
                className={`${textAreaClassName()} min-h-[220px] font-mono text-xs`}
                placeholder={`66.8300, 13.4000\n66.8320, 13.4100\n66.8260, 13.4200`}
              />
            </div>

            <div>
              <Label>Farge</Label>
              <div className="mt-2">
                <ColorPicker
                  value={mapAreaForm.fillColor}
                  onChange={(fillColor) =>
                    setMapAreaForm((current) => ({ ...current, fillColor }))
                  }
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            La feltet stå tomt hvis du vil fjerne området helt.
          </p>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={mapAreaBusy}
              className="rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {mapAreaBusy ? "Lagrer..." : "Lagre kartområde"}
            </button>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Steder på kartet"
        description="Hvert sted får navn, beskrivelse, koordinater, farge og eget ikon. Du kan også legge inn et valgfritt rute-startpunkt for å vise kjørerute langs vei på kartet."
      >
        {locationError && (
          <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">
            {locationError}
          </p>
        )}

        <form onSubmit={handleLocationSubmit} className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Stedsnavn</Label>
              <input
                type="text"
                value={locationForm.title}
                onChange={(event) =>
                  setLocationForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                className={inputClassName()}
                placeholder="Festplassen"
              />
            </div>

            <div>
              <Label>Ikonfarge</Label>
              <div className="mt-2">
                <ColorPicker
                  value={locationForm.iconColor}
                  onChange={(iconColor) =>
                    setLocationForm((current) => ({ ...current, iconColor }))
                  }
                />
              </div>
            </div>
          </div>

          <div>
            <Label>Beskrivelse</Label>
            <textarea
              value={locationForm.description}
              onChange={(event) =>
                setLocationForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className={textAreaClassName()}
              placeholder="Beskriv hva som skjer her eller hvorfor stedet er viktig."
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Breddegrad (lat)</Label>
              <input
                type="number"
                step="0.000001"
                value={locationForm.lat}
                onChange={(event) =>
                  setLocationForm((current) => ({
                    ...current,
                    lat: event.target.value,
                  }))
                }
                className={inputClassName()}
              />
            </div>

            <div>
              <Label>Lengdegrad (lng)</Label>
              <input
                type="number"
                step="0.000001"
                value={locationForm.lng}
                onChange={(event) =>
                  setLocationForm((current) => ({
                    ...current,
                    lng: event.target.value,
                  }))
                }
                className={inputClassName()}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Rute-start breddegrad (valgfritt)</Label>
              <input
                type="number"
                step="0.000001"
                value={locationForm.routeStartLat}
                onChange={(event) =>
                  setLocationForm((current) => ({
                    ...current,
                    routeStartLat: event.target.value,
                  }))
                }
                className={inputClassName()}
                placeholder="66.830000"
              />
            </div>

            <div>
              <Label>Rute-start lengdegrad (valgfritt)</Label>
              <input
                type="number"
                step="0.000001"
                value={locationForm.routeStartLng}
                onChange={(event) =>
                  setLocationForm((current) => ({
                    ...current,
                    routeStartLng: event.target.value,
                  }))
                }
                className={inputClassName()}
                placeholder="13.410000"
              />
            </div>
          </div>

          <div>
            <Label>Velg SVG-ikon</Label>
            <div className="mt-2">
              <LocationIconPicker
                value={locationForm.iconKey}
                onChange={(iconKey) =>
                  setLocationForm((current) => ({ ...current, iconKey }))
                }
                color={locationForm.iconColor}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <Label>Eget ikonbilde (valgfritt)</Label>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setLocationForm((current) => ({
                    ...current,
                    iconImageFile: file,
                    iconImageWidth: null,
                    iconImageHeight: null,
                    removeIconImage: false,
                  }));
                }}
                className={`${inputClassName()} file:mr-4 file:rounded-xl file:border-0 file:bg-[#023e7d] file:px-4 file:py-2 file:text-sm file:font-medium file:text-white`}
              />
              <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                Hvis du velger et bilde her, brukes det direkte på kartet uten
                pin-form. PNG og SVG med transparent bakgrunn fungerer best.
              </p>
            </div>

            {(locationIconDisplayUrl || locationForm.iconImageFile || locationForm.iconImageUrl) && (
              <button
                type="button"
                onClick={() =>
                  setLocationForm((current) => ({
                    ...current,
                    iconImageFile: null,
                    iconImageUrl: null,
                    iconImageWidth: null,
                    iconImageHeight: null,
                    removeIconImage: true,
                  }))
                }
                className="rounded-2xl border border-neutral-300 px-4 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
              >
                Fjern eget bilde
              </button>
            )}
          </div>

          {locationIconDisplayUrl && (
            <div>
              <Label>Forhåndsvisning</Label>
              <div className="mt-2 flex h-24 w-24 items-center justify-center rounded-3xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={locationIconDisplayUrl}
                  alt="Forhåndsvisning av kartikon"
                  className="h-16 w-16 object-contain"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            {editingLocationId && (
              <button
                type="button"
                onClick={resetLocationForm}
                className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
              >
                Avbryt redigering
              </button>
            )}
            <button
              type="submit"
              disabled={locationBusy}
              className="rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {locationBusy
                ? "Lagrer..."
                : editingLocationId
                  ? "Oppdater sted"
                  : "Legg til sted"}
            </button>
          </div>
        </form>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {locations.map((location) => {
            const usageCount = locationUsageCount.get(location.id) ?? 0;

            return (
              <article
                key={location.id}
                className="rounded-[1.75rem] border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex items-start gap-3">
                    <span
                      className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                      style={
                        location.iconImageUrl
                          ? undefined
                          : { backgroundColor: `${location.iconColor}20` }
                      }
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getMeloydaganLocationVisualUrl(location)}
                        alt=""
                        className="h-[26px] w-[26px] object-contain"
                      />
                    </span>
                    <div className="min-w-0">
                      <h3 className="break-words text-lg font-semibold text-neutral-950 dark:text-neutral-50">
                        {location.title}
                      </h3>
                      <p className="break-all text-xs text-neutral-500 dark:text-neutral-400">
                        {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                      </p>
                    </div>
                  </div>

                  <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLocationId(location.id);
                        setLocationForm({
                          title: location.title,
                          description: location.description,
                          lat: String(location.lat),
                          lng: String(location.lng),
                          routeStartLat:
                            location.routeStartLat != null
                              ? String(location.routeStartLat)
                              : "",
                          routeStartLng:
                            location.routeStartLng != null
                              ? String(location.routeStartLng)
                              : "",
                          iconKey: location.iconKey,
                          iconColor: location.iconColor,
                          iconImageFile: null,
                          iconImageUrl: location.iconImageUrl ?? null,
                          iconImageWidth: location.iconImageWidth ?? null,
                          iconImageHeight: location.iconImageHeight ?? null,
                          removeIconImage: false,
                        });
                      }}
                      className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 sm:flex-none dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                    >
                      Rediger
                    </button>
                    <button
                      type="button"
                      disabled={usageCount > 0}
                      onClick={() =>
                        setDeleteTarget({
                          kind: "location",
                          id: location.id,
                          label: location.title,
                        })
                      }
                      className="flex-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none dark:border-red-900/40 dark:text-red-300 dark:hover:bg-red-950/20"
                    >
                      Slett
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-7 text-neutral-700 dark:text-neutral-300">
                  {location.description}
                </p>

                <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
                  {location.routeStartLat != null && location.routeStartLng != null
                    ? "Rute langs vei er aktiv for dette stedet."
                    : "Ingen rute-start lagt inn for dette stedet."}
                </p>

                <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
                  {usageCount > 0
                    ? `Brukes av ${usageCount} programpost${usageCount > 1 ? "er" : ""}. Fjern koblingen fra programmet før du sletter stedet.`
                    : "Stedet kan slettes direkte."}
                </p>
              </article>
            );
          })}

          {locations.length === 0 && (
            <p className="rounded-[1.75rem] border border-dashed border-neutral-300 px-5 py-8 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
              Ingen steder lagt til enda.
            </p>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="Eventtyper"
        description="Lag egne typer som sceneprogram, mat, aktivitet eller noe helt annet, og gi hver type en passende emoji."
      >
        {eventTypeError && (
          <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">
            {eventTypeError}
          </p>
        )}

        <form onSubmit={handleEventTypeSubmit} className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Navn på eventtype</Label>
              <input
                type="text"
                value={eventTypeForm.name}
                onChange={(event) =>
                  setEventTypeForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                className={inputClassName()}
                placeholder="Konsert"
              />
            </div>

            <div>
              <Label>Farge</Label>
              <div className="mt-2">
                <ColorPicker
                  value={eventTypeForm.color}
                  onChange={(color) =>
                    setEventTypeForm((current) => ({ ...current, color }))
                  }
                />
              </div>
            </div>
          </div>

          <div>
            <Label>Kort beskrivelse</Label>
            <textarea
              value={eventTypeForm.description}
              onChange={(event) =>
                setEventTypeForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className={textAreaClassName()}
              placeholder="Hva betyr denne typen i programmet?"
            />
          </div>

          <div>
            <Label>Emoji</Label>
            <div className="mt-2">
              <EmojiPicker
                value={eventTypeForm.emoji}
                onChange={(emoji) =>
                  setEventTypeForm((current) => ({ ...current, emoji }))
                }
                color={eventTypeForm.color}
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            {editingEventTypeId && (
              <button
                type="button"
                onClick={resetEventTypeForm}
                className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
              >
                Avbryt redigering
              </button>
            )}
            <button
              type="submit"
              disabled={eventTypeBusy}
              className="rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {eventTypeBusy
                ? "Lagrer..."
                : editingEventTypeId
                  ? "Oppdater eventtype"
                  : "Legg til eventtype"}
            </button>
          </div>
        </form>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {eventTypes.map((eventType) => {
            const usageCount = eventTypeUsageCount.get(eventType.id) ?? 0;

            return (
              <article
                key={eventType.id}
                className="rounded-[1.75rem] border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span
                      className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-xl"
                      style={{
                        backgroundColor: `${eventType.color}20`,
                        color: eventType.color,
                      }}
                    >
                      {eventType.emoji}
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold text-neutral-950 dark:text-neutral-50">
                        {eventType.name}
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {eventType.description || "Ingen beskrivelse lagt til."}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEventTypeId(eventType.id);
                        setEventTypeForm({
                          name: eventType.name,
                          description: eventType.description,
                          emoji: eventType.emoji,
                          color: eventType.color,
                        });
                      }}
                      className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                    >
                      Rediger
                    </button>
                    <button
                      type="button"
                      disabled={usageCount > 0}
                      onClick={() =>
                        setDeleteTarget({
                          kind: "eventType",
                          id: eventType.id,
                          label: eventType.name,
                        })
                      }
                      className="rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/40 dark:text-red-300 dark:hover:bg-red-950/20"
                    >
                      Slett
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
                  {usageCount > 0
                    ? `Brukes av ${usageCount} programpost${usageCount > 1 ? "er" : ""}. Fjern koblingen før sletting.`
                    : "Kan slettes direkte."}
                </p>
              </article>
            );
          })}

          {eventTypes.length === 0 && (
            <p className="rounded-[1.75rem] border border-dashed border-neutral-300 px-5 py-8 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
              Ingen eventtyper laget enda.
            </p>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="Nyheter"
        description="Lag nyhetssaker med tittel, kort beskrivelse, bilde og brødtekst. De vises på den offentlige siden i en vertikalt scrollbar seksjon."
      >
        {newsError && (
          <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">
            {newsError}
          </p>
        )}

        <form onSubmit={handleNewsSubmit} className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Tittel</Label>
              <input
                type="text"
                value={newsForm.title}
                onChange={(event) =>
                  setNewsForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                className={inputClassName()}
                placeholder="Festivalcampen åpner fredag"
              />
            </div>

            <div>
              <Label>Kort beskrivelse</Label>
              <input
                type="text"
                value={newsForm.description}
                onChange={(event) =>
                  setNewsForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                className={inputClassName()}
                placeholder="En kort ingress som vises i kortet."
              />
            </div>
          </div>

          <div>
            <Label>Brødtekst</Label>
            <textarea
              value={newsForm.body}
              onChange={(event) =>
                setNewsForm((current) => ({
                  ...current,
                  body: event.target.value,
                }))
              }
              className={`${textAreaClassName()} min-h-[180px]`}
              placeholder="Skriv hele nyhetssaken her."
            />
          </div>

          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <Label>Bilde (valgfritt)</Label>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setNewsForm((current) => ({
                    ...current,
                    imageFile: file,
                    removeImage: false,
                  }));
                }}
                className={`${inputClassName()} file:mr-4 file:rounded-xl file:border-0 file:bg-[#023e7d] file:px-4 file:py-2 file:text-sm file:font-medium file:text-white`}
              />
            </div>

            {(newsImageDisplayUrl || newsForm.imageFile || newsForm.imageUrl) && (
              <button
                type="button"
                onClick={() =>
                  setNewsForm((current) => ({
                    ...current,
                    imageFile: null,
                    imageUrl: null,
                    removeImage: true,
                  }))
                }
                className="rounded-2xl border border-neutral-300 px-4 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
              >
                Fjern bilde
              </button>
            )}
          </div>

          {newsImageDisplayUrl && (
            <div>
              <Label>Forhåndsvisning</Label>
              <div className="mt-2 overflow-hidden rounded-3xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={newsImageDisplayUrl}
                  alt="Forhåndsvisning av nyhetsbilde"
                  className="h-48 w-full object-cover"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            {editingNewsId && (
              <button
                type="button"
                onClick={resetNewsForm}
                className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
              >
                Avbryt redigering
              </button>
            )}
            <button
              type="submit"
              disabled={newsBusy}
              className="rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {newsBusy
                ? "Lagrer..."
                : editingNewsId
                  ? "Oppdater nyhet"
                  : "Legg til nyhet"}
            </button>
          </div>
        </form>

        <div className="mt-8 grid max-h-[900px] gap-4 overflow-y-auto pr-1 lg:grid-cols-2">
          {newsItems.map((newsItem) => (
            <article
              key={newsItem.id}
              className="rounded-[1.75rem] border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
            >
              {newsItem.imageUrl && (
                <div className="mb-4 overflow-hidden rounded-3xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={newsItem.imageUrl}
                    alt={newsItem.title}
                    className="h-48 w-full object-cover"
                  />
                </div>
              )}

              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">
                    {newsItem.title}
                  </h3>
                  <p className="mt-2 text-sm font-medium text-neutral-600 dark:text-neutral-300">
                    {newsItem.description}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNewsId(newsItem.id);
                      setNewsForm({
                        title: newsItem.title,
                        description: newsItem.description,
                        body: newsItem.body,
                        imageFile: null,
                        imageUrl: newsItem.imageUrl ?? null,
                        removeImage: false,
                      });
                    }}
                    className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                  >
                    Rediger
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: "news",
                        id: newsItem.id,
                        label: newsItem.title,
                      })
                    }
                    className="rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 dark:border-red-900/40 dark:text-red-300 dark:hover:bg-red-950/20"
                  >
                    Slett
                  </button>
                </div>
              </div>

              <p className="mt-4 line-clamp-6 whitespace-pre-line text-sm leading-7 text-neutral-700 dark:text-neutral-300">
                {newsItem.body}
              </p>
            </article>
          ))}

          {newsItems.length === 0 && (
            <p className="rounded-[1.75rem] border border-dashed border-neutral-300 px-5 py-8 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
              Ingen nyheter lagt til enda.
            </p>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="Tips og triks"
        description="Legg til nyttige festival-tips med stor ikonvisning og en lenke-knapp. Seksjonen vises nederst på den offentlige siden og kan rulles horisontalt på mobil."
      >
        {tipError && (
          <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">
            {tipError}
          </p>
        )}

        <form onSubmit={handleTipSubmit} className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Tittel</Label>
              <input
                type="text"
                value={tipForm.title}
                onChange={(event) =>
                  setTipForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                className={inputClassName()}
                placeholder="Hvor parkerer jeg?"
              />
            </div>

            <div>
              <Label>Lenke</Label>
              <input
                type="url"
                value={tipForm.linkUrl}
                onChange={(event) =>
                  setTipForm((current) => ({
                    ...current,
                    linkUrl: event.target.value,
                  }))
                }
                className={inputClassName()}
                placeholder="https://..."
              />
            </div>
          </div>

          <div>
            <Label>Stor ikon</Label>
            <div className="mt-2">
              <TipEmojiPicker
                value={tipForm.emoji}
                onChange={(emoji) =>
                  setTipForm((current) => ({ ...current, emoji }))
                }
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            {editingTipId && (
              <button
                type="button"
                onClick={resetTipForm}
                className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
              >
                Avbryt redigering
              </button>
            )}
            <button
              type="submit"
              disabled={tipBusy}
              className="rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {tipBusy
                ? "Lagrer..."
                : editingTipId
                  ? "Oppdater tips"
                  : "Legg til tips"}
            </button>
          </div>
        </form>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {tips.map((tip) => (
            <article
              key={tip.id}
              className="rounded-[1.75rem] border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="flex flex-col gap-4">
                <div className="inline-flex h-20 w-20 items-center justify-center rounded-[1.75rem] bg-neutral-100 text-5xl dark:bg-neutral-800">
                  {tip.emoji}
                </div>

                <div>
                  <h3 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">
                    {tip.title}
                  </h3>
                  <p className="mt-2 break-all text-xs text-neutral-500 dark:text-neutral-400">
                    {tip.linkUrl}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTipId(tip.id);
                      setTipForm({
                        title: tip.title,
                        emoji: tip.emoji,
                        linkUrl: tip.linkUrl,
                      });
                    }}
                    className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                  >
                    Rediger
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: "tip",
                        id: tip.id,
                        label: tip.title,
                      })
                    }
                    className="rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 dark:border-red-900/40 dark:text-red-300 dark:hover:bg-red-950/20"
                  >
                    Slett
                  </button>
                </div>
              </div>
            </article>
          ))}

          {tips.length === 0 && (
            <p className="rounded-[1.75rem] border border-dashed border-neutral-300 px-5 py-8 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
              Ingen tips lagt til enda.
            </p>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="Program"
        description="Her oppretter du selve programpostene som vises på den offentlige siden."
      >
        {eventError && (
          <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">
            {eventError}
          </p>
        )}

        <form onSubmit={handleEventSubmit} className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Tittel</Label>
              <input
                type="text"
                value={eventForm.title}
                onChange={(event) =>
                  setEventForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                className={inputClassName()}
                placeholder="Åpningskonsert"
              />
            </div>

            <div>
              <Label>Eventtype</Label>
              <select
                value={eventForm.eventTypeId}
                onChange={(event) =>
                  setEventForm((current) => ({
                    ...current,
                    eventTypeId: event.target.value,
                  }))
                }
                className={inputClassName()}
              >
                <option value="">Velg type</option>
                {eventTypes.map((eventType) => (
                  <option key={eventType.id} value={eventType.id}>
                    {eventType.emoji} {eventType.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <Label>Beskrivelse</Label>
            <textarea
              value={eventForm.description}
              onChange={(event) =>
                setEventForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className={textAreaClassName()}
              placeholder="Skriv kort om programposten."
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label>Dato</Label>
              <input
                type="date"
                value={eventForm.date}
                onChange={(event) =>
                  setEventForm((current) => ({
                    ...current,
                    date: event.target.value,
                  }))
                }
                className={inputClassName()}
              />
            </div>

            <div>
              <Label>Starttid</Label>
              <input
                type="time"
                value={eventForm.startTime}
                onChange={(event) =>
                  setEventForm((current) => ({
                    ...current,
                    startTime: event.target.value,
                  }))
                }
                className={inputClassName()}
              />
            </div>

            <div>
              <Label>Sluttid</Label>
              <input
                type="time"
                value={eventForm.endTime}
                onChange={(event) =>
                  setEventForm((current) => ({
                    ...current,
                    endTime: event.target.value,
                  }))
                }
                className={inputClassName()}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Koblet til sted på kartet</Label>
              <select
                value={eventForm.locationId}
                onChange={(event) =>
                  setEventForm((current) => ({
                    ...current,
                    locationId: event.target.value,
                  }))
                }
                className={inputClassName()}
              >
                <option value="">Ingen kobling</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label>Stedsnavn som vises (valgfritt)</Label>
              <input
                type="text"
                value={eventForm.venueLabel}
                onChange={(event) =>
                  setEventForm((current) => ({
                    ...current,
                    venueLabel: event.target.value,
                  }))
                }
                className={inputClassName()}
                placeholder="Festplassen / Samfunnshuset / lignende"
              />
            </div>
          </div>

          <div>
            <Label>Spotify-lenke eller embed-lenke (valgfritt)</Label>
            <input
              type="url"
              value={eventForm.spotifyEmbedUrl}
              onChange={(event) =>
                setEventForm((current) => ({
                  ...current,
                  spotifyEmbedUrl: event.target.value,
                }))
              }
              className={inputClassName()}
              placeholder="https://open.spotify.com/artist/..."
            />
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              Du kan lime inn vanlig Spotify-lenke eller embed-lenke. Programmet gjør den om til en spiller automatisk.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <Label>Programbilde (valgfritt)</Label>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setEventForm((current) => ({
                    ...current,
                    imageFile: file,
                    removeImage: false,
                  }));
                }}
                className={`${inputClassName()} file:mr-4 file:rounded-xl file:border-0 file:bg-[#023e7d] file:px-4 file:py-2 file:text-sm file:font-medium file:text-white`}
              />
              <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                Bildet lastes opp i original kvalitet. For best resultat bør du bruke et bredt bilde med god oppløsning.
              </p>
            </div>

            {(eventImageDisplayUrl || eventForm.imageFile || eventForm.imageUrl) && (
              <button
                type="button"
                onClick={() =>
                  setEventForm((current) => ({
                    ...current,
                    imageFile: null,
                    imageUrl: null,
                    removeImage: true,
                  }))
                }
                className="rounded-2xl border border-neutral-300 px-4 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
              >
                Fjern bilde
              </button>
            )}
          </div>

          {eventImageDisplayUrl && (
            <div>
              <Label>Forhåndsvisning</Label>
              <div className="mt-2 overflow-hidden rounded-3xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={eventImageDisplayUrl}
                  alt="Forhåndsvisning av programbilde"
                  className="max-h-[26rem] w-full object-contain"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            {editingEventId && (
              <button
                type="button"
                onClick={resetEventForm}
                className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
              >
                Avbryt redigering
              </button>
            )}
            <button
              type="submit"
              disabled={eventBusy}
              className="rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {eventBusy
                ? "Lagrer..."
                : editingEventId
                  ? "Oppdater programpost"
                  : "Legg til programpost"}
            </button>
          </div>
        </form>

        <div className="mt-8 grid gap-4">
          {events.map((programItem) => (
            <article
              key={programItem.id}
              className="rounded-[1.75rem] border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
            >
              {programItem.imageUrl && (
                <div className="mb-4 overflow-hidden rounded-3xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={programItem.imageUrl}
                    alt={programItem.title}
                    className="max-h-[24rem] w-full object-contain"
                  />
                </div>
              )}

              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                      {programItem.date}
                    </span>
                    <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                      {programItem.startTime}
                      {programItem.endTime ? ` - ${programItem.endTime}` : ""}
                    </span>
                    {programItem.eventTypeId && (
                      <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                        {eventTypeById.get(programItem.eventTypeId)?.emoji ?? "🎉"}{" "}
                        {eventTypeById.get(programItem.eventTypeId)?.name ??
                          "Ukjent type"}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-xl font-semibold text-neutral-950 dark:text-neutral-50">
                    {programItem.title}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-neutral-700 dark:text-neutral-300">
                    {programItem.description || "Ingen beskrivelse lagt til."}
                  </p>
                  <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
                    Vises som sted:{" "}
                    {programItem.locationId
                      ? (locationNameById.get(programItem.locationId) ??
                        programItem.venueLabel ??
                        "Ukjent sted")
                      : programItem.venueLabel || "Ikke satt"}
                  </p>
                  {programItem.spotifyEmbedUrl && (
                    <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                      Spotify-spiller er lagt til.
                    </p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEventId(programItem.id);
                      setEventForm({
                        title: programItem.title,
                        description: programItem.description,
                        date: programItem.date,
                        startTime: programItem.startTime,
                        endTime: programItem.endTime,
                        eventTypeId: programItem.eventTypeId,
                        locationId: programItem.locationId,
                        venueLabel: programItem.venueLabel,
                        spotifyEmbedUrl: programItem.spotifyEmbedUrl ?? "",
                        imageFile: null,
                        imageUrl: programItem.imageUrl ?? null,
                        removeImage: false,
                      });
                    }}
                    className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                  >
                    Rediger
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: "event",
                        id: programItem.id,
                        label: programItem.title,
                      })
                    }
                    className="rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 dark:border-red-900/40 dark:text-red-300 dark:hover:bg-red-950/20"
                  >
                    Slett
                  </button>
                </div>
              </div>
            </article>
          ))}

          {events.length === 0 && (
            <p className="rounded-[1.75rem] border border-dashed border-neutral-300 px-5 py-8 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
              Ingen programposter lagt til enda.
            </p>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="Galleri"
        description="Last opp bilder som vises i et eget galleri på Meløydagan-siden."
      >
        {galleryError && (
          <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">
            {galleryError}
          </p>
        )}

        <form onSubmit={handleGallerySubmit} className="grid gap-5">
          <div>
            <Label>Tittel (valgfritt)</Label>
            <input
              type="text"
              value={galleryForm.title}
              onChange={(event) =>
                setGalleryForm((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              className={inputClassName()}
              placeholder="Stemning fra lørdagen"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <Label>Galleribilde</Label>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setGalleryForm((current) => ({
                    ...current,
                    imageFile: file,
                    removeImage: false,
                  }));
                }}
                className={`${inputClassName()} file:mr-4 file:rounded-xl file:border-0 file:bg-[#023e7d] file:px-4 file:py-2 file:text-sm file:font-medium file:text-white`}
              />
              <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                Bildet lastes opp i original kvalitet. Brede bilder fungerer best i galleriet.
              </p>
            </div>

            {(galleryImageDisplayUrl || galleryForm.imageFile || galleryForm.imageUrl) && (
              <button
                type="button"
                onClick={() =>
                  setGalleryForm((current) => ({
                    ...current,
                    imageFile: null,
                    imageUrl: null,
                    removeImage: true,
                  }))
                }
                className="rounded-2xl border border-neutral-300 px-4 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
              >
                Fjern bilde
              </button>
            )}
          </div>

          {galleryImageDisplayUrl && (
            <div>
              <Label>Forhåndsvisning</Label>
              <div className="mt-2 overflow-hidden rounded-3xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={galleryImageDisplayUrl}
                  alt="Forhåndsvisning av galleribilde"
                  className="max-h-[30rem] w-full object-contain"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            {editingGalleryId && (
              <button
                type="button"
                onClick={resetGalleryForm}
                className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900"
              >
                Avbryt redigering
              </button>
            )}
            <button
              type="submit"
              disabled={galleryBusy}
              className="rounded-2xl bg-[#023e7d] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#034d99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {galleryBusy
                ? "Lagrer..."
                : editingGalleryId
                  ? "Oppdater bilde"
                  : "Legg til bilde"}
            </button>
          </div>
        </form>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {galleryItems.map((galleryItem) => (
            <article
              key={galleryItem.id}
              className="rounded-[1.75rem] border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="overflow-hidden rounded-3xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={galleryItem.imageUrl}
                  alt={galleryItem.title || "Galleribilde"}
                  className="h-56 w-full object-cover"
                />
              </div>

              {galleryItem.title && (
                <h3 className="mt-4 text-lg font-semibold text-neutral-950 dark:text-neutral-50">
                  {galleryItem.title}
                </h3>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingGalleryId(galleryItem.id);
                    setGalleryForm({
                      title: galleryItem.title,
                      imageFile: null,
                      imageUrl: galleryItem.imageUrl,
                      removeImage: false,
                    });
                  }}
                  className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                >
                  Rediger
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({
                      kind: "gallery",
                      id: galleryItem.id,
                      label: galleryItem.title || "Galleribilde",
                    })
                  }
                  className="rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 dark:border-red-900/40 dark:text-red-300 dark:hover:bg-red-950/20"
                >
                  Slett
                </button>
              </div>
            </article>
          ))}

          {galleryItems.length === 0 && (
            <p className="rounded-[1.75rem] border border-dashed border-neutral-300 px-5 py-8 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
              Ingen bilder lagt til enda.
            </p>
          )}
        </div>
      </SectionCard>

      <ConfirmActionModal
        isOpen={deleteTarget !== null}
        onClose={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
        onConfirm={handleDeleteConfirm}
        title="Slett element?"
        description={
          deleteTarget
            ? `Dette sletter "${deleteTarget.label}" permanent.`
            : "Denne handlingen kan ikke angres."
        }
        confirmText="Slett"
        loading={deleteBusy}
      />
    </main>
  );
}
