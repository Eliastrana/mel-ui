import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import {
  transportDate,
  transportRoutes,
  TRANSPORT_TIME_ZONE,
  type Departure,
  type TransportSchedule,
} from "./transport";

dayjs.extend(utc);
dayjs.extend(timezone);

export const ENTUR_URL = "https://api.entur.io/journey-planner/v3/graphql";

export const departuresQuery = (limit: number) => `
  query MeloyaDepartures($ids: [String!]!, $start: DateTime!, $range: Int!) {
    stopPlaces(ids: $ids) {
      id
      estimatedCalls(startTime: $start, timeRange: $range,
        numberOfDepartures: ${limit}, numberOfDeparturesPerLineAndDestinationDisplay: ${limit}) {
        aimedDepartureTime expectedDepartureTime realtime cancellation forBoarding requestStop
        notices { text }
        serviceJourney { id line { publicCode transportMode } notices { text } }
        serviceJourneyEstimatedCalls {
          next(count: 100) {
            forAlighting cancellation requestStop
            notices { text }
            quay { stopPlace { id } }
          }
        }
      }
    }
  }
`;
export const DEPARTURES_QUERY = departuresQuery(100);

export type EnturCall = {
  aimedDepartureTime: string;
  expectedDepartureTime: string;
  realtime: boolean;
  cancellation: boolean;
  forBoarding: boolean;
  requestStop: boolean;
  notices: { text: string }[];
  serviceJourney: {
    id: string;
    line: { publicCode: string; transportMode: string };
    notices: { text: string }[];
  };
  serviceJourneyEstimatedCalls: {
    next: {
      forAlighting: boolean;
      cancellation: boolean;
      requestStop: boolean;
      notices: { text: string }[];
      quay: { stopPlace: { id: string } };
    }[];
  };
};

export type EnturStop = { id: string; estimatedCalls: EnturCall[] };

export function scheduleWindow(now: Date, days = 2) {
  const today = transportDate(now);
  // Construct each midnight independently: a Norwegian day can be 23 or 25 hours.
  const list = Array.from({ length: days }, (_, i) => dayjs.utc(today).add(i, "day").format("YYYY-MM-DD"));
  const endDate = dayjs.utc(today).add(days, "day").format("YYYY-MM-DD");
  const start = dayjs.tz(today, TRANSPORT_TIME_ZONE);
  const end = dayjs.tz(endDate, TRANSPORT_TIME_ZONE);
  return {
    today,
    tomorrow: list[1],
    days: list,
    start: start.toISOString(),
    range: end.diff(start, "second"),
  };
}

export function mapDepartures(
  stops: EnturStop[],
  now: Date,
  daysAhead = 2,
  limit = 100,
): TransportSchedule {
  const { today, tomorrow, days } = scheduleWindow(now, daysAhead);
  const routes: TransportSchedule["routes"] = {};
  for (const route of transportRoutes) {
    const stop = stops.find((item) => item.id === route.fromStop);
    // A missing stop or truncated board must not be presented as a complete timetable.
    if (
      !stop ||
      !Array.isArray(stop.estimatedCalls) ||
      stop.estimatedCalls.length >= limit
    ) {
      throw new Error(`Incomplete Entur departure board: ${route.fromStop}`);
    }
    const departures = new Map<string, Departure>();
    for (const call of stop.estimatedCalls) {
      if (
        !call.forBoarding ||
        call.serviceJourney.line.transportMode !==
          (route.mode === "bus" ? "bus" : "water")
      )
        continue;
      // Quays separate ferry and express boat. Check onward calls rather than the
      // headsign, including repeated visits to Meløysund on a circular journey.
      const destination = call.serviceJourneyEstimatedCalls.next.find(
        (next) => next.quay.stopPlace.id === route.toStop && next.forAlighting,
      );
      if (!destination) continue;
      const date = transportDate(call.expectedDepartureTime);
      if (!days.includes(date)) continue;
      const id = `${call.serviceJourney.id}:${call.aimedDepartureTime}`;
      departures.set(id, {
        id,
        aimedDepartureTime: call.aimedDepartureTime,
        expectedDepartureTime: call.expectedDepartureTime,
        realtime: call.realtime,
        cancelled: call.cancellation || destination.cancellation,
        requestStop: call.requestStop || destination.requestStop,
        line: call.serviceJourney.line.publicCode,
        notices: [
          ...new Set(
            [
              ...call.notices,
              ...call.serviceJourney.notices,
              ...destination.notices,
            ].map((notice) => notice.text),
          ),
        ],
      });
    }
    routes[route.id] = [...departures.values()].sort(
      (a, b) =>
        Date.parse(a.expectedDepartureTime) -
        Date.parse(b.expectedDepartureTime),
    );
  }
  return { fetchedAt: now.toISOString(), today, tomorrow, days, routes };
}

/** `days` = how many days the schedule covers, today included (2 = today and tomorrow). */
export async function fetchTransportSchedule(days = 2): Promise<TransportSchedule> {
  const now = new Date();
  const { start, range } = scheduleWindow(now, days);
  const limit = days > 2 ? 400 : 100;
  // Hermes has no AbortSignal.timeout.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  const response = await fetch(ENTUR_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "ET-Client-Name": "meloyapp-departureboard",
    },
    body: JSON.stringify({
      query: departuresQuery(limit),
      variables: {
        ids: [...new Set(transportRoutes.map((route) => route.fromStop))],
        start,
        range,
      },
    }),
    signal: controller.signal,
  });
  clearTimeout(timer);
  if (!response.ok) throw new Error(`Entur returned HTTP ${response.status}`);
  const result = (await response.json()) as {
    data?: { stopPlaces?: EnturStop[] };
    errors?: { message: string }[];
  };
  // GraphQL can report errors in a successful HTTP response, with partial data.
  if (result.errors?.length || !Array.isArray(result.data?.stopPlaces)) {
    throw new Error("Entur returned incomplete timetable data");
  }
  return mapDepartures(result.data.stopPlaces, now, days, limit);
}
