import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Palette } from "@/constants/theme";
import { useAuth } from "@/components/auth/AuthProvider";
import { clearVoteOnPoll, getMyVote, subscribePoll, voteOnPoll, type PollDoc } from "@/lib/polls";
import { answerFeedback } from "@/lib/feedback";
import { Tappable } from "@/components/ui/kit";

type Props = { pollId: string; question: string; options: { id: string; label: string }[] };

export default function PollBlock({ pollId, question, options }: Props) {
    const { user } = useAuth();
    const [poll, setPoll] = useState<PollDoc | null>(null);
    const [mine, setMine] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => subscribePoll(pollId, setPoll), [pollId]);
    useEffect(() => {
        if (!user) { setMine(null); return; }
        let live = true;
        getMyVote(pollId, user.uid).then((v) => live && setMine(v)).catch(() => {});
        return () => { live = false; };
    }, [pollId, user]);

    const shown = poll?.options?.length ? poll.options : options.map((o) => ({ ...o, votes: 0 }));
    const total = useMemo(() => shown.reduce((s, o) => s + (o.votes ?? 0), 0), [shown]);
    const hasVoted = !!mine && !!user;

    async function vote(id: string) {
        if (!user || saving) return;
        setSaving(true);
        setError(null);
        try {
            await voteOnPoll(pollId, id);
            setMine(id);
            answerFeedback(true);
        } catch {
            setError("Kunne ikke lagre stemmen. Prøv igjen.");
        } finally {
            setSaving(false);
        }
    }

    async function clear() {
        if (!user || saving) return;
        setSaving(true);
        try {
            await clearVoteOnPoll(pollId);
            setMine(null);
        } catch {
            setError("Kunne ikke fjerne stemmen.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <View style={styles.card} accessibilityLabel={`Avstemning: ${question}`}>
            <Text style={styles.eyebrow}>Avstemning</Text>
            <Text style={styles.question}>{question}</Text>
            <View style={{ gap: 8, marginTop: 14 }}>
                {shown.map((o) => {
                    const pct = total ? Math.round(((o.votes ?? 0) / total) * 100) : 0;
                    const selected = mine === o.id;
                    return (
                        <Tappable key={o.id} haptic={false} disabled={saving || !user} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => vote(o.id)} style={[styles.option, selected && styles.optionSelected]}>
                            {hasVoted ? <View style={[styles.bar, { width: `${pct}%` }, selected && { backgroundColor: Palette.accent, opacity: 0.18 }]} /> : null}
                            <Text style={[styles.optionLabel, selected && { fontWeight: "700" }]}>{o.label}</Text>
                            {hasVoted ? <Text style={styles.pct}>{pct}%</Text> : null}
                        </Tappable>
                    );
                })}
            </View>
            <View style={styles.footer}>
                <Text style={styles.meta}>{hasVoted ? `${total} ${total === 1 ? "stemme" : "stemmer"}` : "Velg et alternativ for å se resultatet"}</Text>
                {hasVoted ? <Tappable hitSlop={10} onPress={clear}><Text style={styles.clear}>Fjern stemme</Text></Tappable> : null}
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    card: { marginVertical: 16, padding: 18, borderRadius: 20, borderCurve: "continuous", backgroundColor: Palette.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: Palette.border },
    eyebrow: { fontSize: 14, fontWeight: "600", color: Palette.accent },
    question: { marginTop: 6, fontSize: 19, lineHeight: 25, fontWeight: "700", color: Palette.ink },
    option: { minHeight: 48, borderRadius: 14, borderCurve: "continuous", paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", overflow: "hidden", backgroundColor: Palette.inset },
    optionSelected: { borderWidth: 1.5, borderColor: Palette.accent },
    bar: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: Palette.border },
    optionLabel: { flex: 1, fontSize: 16, color: Palette.ink },
    pct: { fontSize: 14, fontWeight: "700", color: Palette.ink, marginLeft: 10 },
    footer: { flexDirection: "row", justifyContent: "space-between", marginTop: 12 },
    meta: { fontSize: 13, color: Palette.secondary },
    clear: { fontSize: 13, fontWeight: "600", color: Palette.accent },
    error: { marginTop: 8, color: "#B3261E", fontSize: 13 },
});
