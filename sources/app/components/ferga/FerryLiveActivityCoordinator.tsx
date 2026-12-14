import { useEffect } from 'react';
import { AppState } from 'react-native';
import { NativeFerry, showFerryDeparture, type FerryLiveStatus } from '@/lib/ferryLiveActivity';
import { useAuth } from '@/components/auth/AuthProvider';

/** Foreground refreshes use the app data path; background refreshes come from APNs. */
export default function FerryLiveActivityCoordinator() {
    const { user, loading } = useAuth();
    useEffect(() => {
        if (!NativeFerry || loading) return;
        if (!user) { void NativeFerry.setEnabled(false).catch(() => {}); return; }
        let disposed = false;
        let fetching = false;
        async function refresh(status?: FerryLiveStatus) {
            if (disposed || fetching || AppState.currentState !== 'active') return;
            fetching = true;
            try {
                const current = status ?? await NativeFerry!.getStatus();
                if (current.enabled && current.stopId) await showFerryDeparture(current.stopId);
            } catch { /* The Live Activity retains its last departure and marks it stale. */ }
            finally { fetching = false; }
        }
        const change = NativeFerry.addListener('onChange', (status) => { void refresh(status); });
        const active = AppState.addEventListener('change', (state) => { if (state === 'active') void refresh(); });
        const timer = setInterval(() => { void refresh(); }, 60_000);
        void refresh();
        return () => { disposed = true; change.remove(); active.remove(); clearInterval(timer); };
    }, [user, loading]);
    return null;
}
