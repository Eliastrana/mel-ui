import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from '@/lib/firebaseClient';
import NativeFerry from '@/modules/ferry-live-activity';
import { fetchTransportSchedule } from './entur';
import { nextFerryDeparture, type FerryStopId } from './ferryDepartures';

export { default as NativeFerry } from '@/modules/ferry-live-activity';
export type { FerryLiveStatus } from '@/modules/ferry-live-activity';

export async function enableFerryLiveActivity() {
    if (!NativeFerry) throw new Error('Installer den nye iOS-versjonen for å bruke fergekort.');
    const deviceId = await AsyncStorage.getItem('ferry-live-device-id');
    const register = httpsCallable<{ deviceId: string | null }, { deviceId: string; secret: string; eventURL: string }>(getFunctions(app, 'europe-west1'), 'registerFerryLiveDevice');
    const result = await register({ deviceId });
    await AsyncStorage.setItem('ferry-live-device-id', result.data.deviceId);
    await NativeFerry.configure(JSON.stringify(result.data));
    await NativeFerry.setEnabled(true);
}

/** The regular ferry cards and the Live Activity fetch and select the same Entur departures. */
export async function showFerryDeparture(stopId: FerryStopId) {
    if (!NativeFerry || AppState.currentState !== 'active') return;
    const schedule = await fetchTransportSchedule();
    const next = nextFerryDeparture(schedule, stopId);
    if (!next) throw new Error('Ingen kommende fergeavganger er tilgjengelige.');
    if (AppState.currentState !== 'active') return;
    await NativeFerry.startOrUpdate(JSON.stringify({
        stopId: next.stop.id, stopName: next.stop.name,
        state: {
            destination: next.destination,
            departureAt: Date.parse(next.departure.expectedDepartureTime) / 1000,
            scheduledAt: Date.parse(next.departure.aimedDepartureTime) / 1000,
            fetchedAt: Date.parse(next.fetchedAt) / 1000,
            realtime: next.departure.realtime,
            requestStop: next.departure.requestStop,
            note: next.departure.notices.slice(0, 2).join(' · ').slice(0, 240),
        },
    }));
}
