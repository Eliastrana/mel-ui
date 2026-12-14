import React, { useEffect, useState } from 'react';
import { AppState, Linking, Platform, StyleSheet, Switch, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { Palette } from '@/constants/theme';
import { Button } from '@/components/ui/kit';
import { enableFerryLiveActivity, NativeFerry, showFerryDeparture, type FerryLiveStatus } from '@/lib/ferryLiveActivity';

export default function FerryLiveActivitySetting() {
    const [status, setStatus] = useState<FerryLiveStatus | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    useEffect(() => {
        if (Platform.OS !== 'ios' || !NativeFerry) return;
        const refresh = () => { void NativeFerry!.getStatus().then(setStatus).catch(() => {}); };
        refresh();
        const changed = NativeFerry.addListener('onChange', setStatus);
        const active = AppState.addEventListener('change', (value) => { if (value === 'active') refresh(); });
        return () => { changed.remove(); active.remove(); };
    }, []);
    if (!status?.supported || !NativeFerry) return null;

    async function toggle(value: boolean) {
        if (!NativeFerry || busy) return;
        setBusy(true); setError(null);
        try {
            if (value) {
                if (!status?.activitiesAllowed) throw new Error('Slå på Liveaktiviteter for Meløya i Innstillinger først.');
                const foreground = await Location.requestForegroundPermissionsAsync();
                if (!foreground.granted) throw new Error('Posisjon må være tillatt for å finne kaien du er ved.');
                const background = await Location.requestBackgroundPermissionsAsync();
                if (!background.granted) throw new Error('Velg Alltid for posisjon i Innstillinger for automatiske avgangskort.');
                await enableFerryLiveActivity();
            } else { await NativeFerry.setEnabled(false); }
        } catch (cause) {
            const message = cause instanceof Error ? cause.message : '';
            setError(message.includes('functions/') || message.includes('INTERNAL') || message.includes('NOT_FOUND')
                ? 'Fergetjenesten er ikke tilgjengelig ennå. Prøv igjen senere.' : message || 'Kunne ikke endre innstillingen. Prøv igjen.');
        } finally {
            await NativeFerry.getStatus().then(setStatus).catch(() => {});
            setBusy(false);
        }
    }
    return (
        <View style={styles.card}>
            <View style={styles.row}>
                <Text style={styles.title}>Ferge på låseskjermen</Text>
                <Switch accessibilityLabel="Automatiske fergeavganger på låseskjermen" disabled={busy} value={status.enabled} onValueChange={(value) => void toggle(value)} trackColor={{ true: Palette.accent }} />
            </View>
            <Text style={styles.body}>Vis neste ferge automatisk når du er innenfor 300 meter fra Meløysund, Ørnes eller Vassdalsvik kai. Krever at posisjon er satt til Alltid. Bare hvilken kai du er ved deles med tjenesten.</Text>
            {!status.alwaysLocation || !status.activitiesAllowed ? <Button label="Åpne innstillinger" variant="plain" disabled={busy} onPress={() => { void Linking.openSettings(); }} /> : null}
            {error || status.error ? <Text selectable accessibilityRole="alert" style={styles.error}>{error ?? status.error}</Text> : null}
            {__DEV__ ? <Button label="Forhåndsvis fergekort fra Meløysund" variant="soft" disabled={busy} onPress={() => {
                setBusy(true); setError(null);
                void showFerryDeparture('meloysund').catch((cause) => setError(cause instanceof Error ? cause.message : 'Kunne ikke hente avgang.')).finally(() => setBusy(false));
            }} /> : null}
        </View>
    );
}
const styles = StyleSheet.create({
    card: { padding: 16, borderRadius: 22, borderCurve: 'continuous', backgroundColor: Palette.surface, gap: 10 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { flex: 1, fontSize: 17, fontWeight: '600', color: Palette.ink },
    body: { fontSize: 14, lineHeight: 20, color: Palette.secondary },
    error: { fontSize: 14, lineHeight: 20, color: '#8E1F1A' },
});
