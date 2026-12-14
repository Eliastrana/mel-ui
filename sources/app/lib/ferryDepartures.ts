import { transportRoutes, type Departure, type TransportSchedule } from './transport';

export const ferryStops = [
    { id: 'meloysund', name: 'Meløysund kai', lat: 66.83106, lon: 13.55474, stopPlace: 'NSR:StopPlace:48025' },
    { id: 'ornes', name: 'Ørnes kai', lat: 66.867569, lon: 13.704043, stopPlace: 'NSR:StopPlace:48006' },
    { id: 'vassdalsvik', name: 'Vassdalsvik kai', lat: 66.806496, lon: 13.588927, stopPlace: 'NSR:StopPlace:47996' },
] as const;

export type FerryStop = (typeof ferryStops)[number];
export type FerryStopId = FerryStop['id'];
export const FERRY_STOP_RADIUS_METERS = 300;

/** Use the same ferry routes and estimated departure times as the regular route cards. */
export function nextFerryDeparture(schedule: TransportSchedule, stopId: FerryStopId, now = Date.now()) {
    const stop = ferryStops.find((item) => item.id === stopId);
    if (!stop) return null;
    const options = transportRoutes
        .filter((route) => route.mode === 'ferry' && route.fromStop === stop.stopPlace)
        .flatMap((route) => (schedule.routes[route.id] ?? [])
            .filter((departure) => departureIsUpcoming(departure, now))
            .map((departure) => ({ departure, destination: route.to })))
        .sort((a, b) => Date.parse(a.departure.expectedDepartureTime) - Date.parse(b.departure.expectedDepartureTime));
    const first = options[0];
    if (!first) return null;
    const destinations = [...new Set(options
        .filter((option) => option.departure.id === first.departure.id)
        .map((option) => option.destination))];
    return { stop, departure: first.departure, destination: destinations.join(' / '), fetchedAt: schedule.fetchedAt };
}

export function departureIsUpcoming(departure: Departure, now: number) {
    return !departure.cancelled && Date.parse(departure.expectedDepartureTime) > now - 60_000;
}
