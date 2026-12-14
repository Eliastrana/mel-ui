export const TRANSPORT_TIME_ZONE = "Europe/Oslo";

export type TransportMode = "boat" | "ferry" | "bus";

// Monomodal stop IDs verified against Entur's stop register for Meløy (1837).
export const transportRoutes = [
  {
    id: "boat-to-ornes",
    mode: "boat",
    from: "Meløya",
    to: "Ørnes",
    fromStop: "NSR:StopPlace:48097",
    toStop: "NSR:StopPlace:46882",
  },
  {
    id: "boat-to-meloya",
    mode: "boat",
    from: "Ørnes",
    to: "Meløya",
    fromStop: "NSR:StopPlace:46882",
    toStop: "NSR:StopPlace:48097",
  },
  {
    id: "ferry-to-ornes",
    mode: "ferry",
    from: "Meløya",
    to: "Ørnes",
    fromStop: "NSR:StopPlace:48025",
    toStop: "NSR:StopPlace:48006",
  },
  {
    id: "ferry-from-ornes",
    mode: "ferry",
    from: "Ørnes",
    to: "Meløya",
    fromStop: "NSR:StopPlace:48006",
    toStop: "NSR:StopPlace:48025",
  },
  {
    id: "ferry-to-vassdalsvik",
    mode: "ferry",
    from: "Meløya",
    to: "Vassdalsvik",
    fromStop: "NSR:StopPlace:48025",
    toStop: "NSR:StopPlace:47996",
  },
  {
    id: "ferry-from-vassdalsvik",
    mode: "ferry",
    from: "Vassdalsvik",
    to: "Meløya",
    fromStop: "NSR:StopPlace:47996",
    toStop: "NSR:StopPlace:48025",
  },
  {
    id: "bus-to-meloysund",
    mode: "bus",
    from: "Meløygården",
    to: "Meløysund",
    fromStop: "NSR:StopPlace:48951",
    toStop: "NSR:StopPlace:47065",
  },
  {
    id: "bus-to-meloygarden",
    mode: "bus",
    from: "Meløysund",
    to: "Meløygården",
    fromStop: "NSR:StopPlace:47065",
    toStop: "NSR:StopPlace:48951",
  },
] as const;

export type TransportRoute = (typeof transportRoutes)[number];
export type Departure = {
  id: string;
  aimedDepartureTime: string;
  expectedDepartureTime: string;
  realtime: boolean;
  cancelled: boolean;
  requestStop: boolean;
  line: string;
  notices: string[];
};

export type TransportSchedule = {
  fetchedAt: string;
  today: string;
  tomorrow: string;
  /** Every day the schedule covers, today first (YYYY-MM-DD, Oslo time). */
  days: string[];
  routes: Record<string, Departure[]>;
};

export function transportDate(value: Date | string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: TRANSPORT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

export function transportTime(value: Date | string): string {
  return new Intl.DateTimeFormat("nb-NO", {
    timeZone: TRANSPORT_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
