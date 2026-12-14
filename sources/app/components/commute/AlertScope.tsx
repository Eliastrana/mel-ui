import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Palette } from "@/constants/theme";
import Segmented from "@/components/ui/Segmented";

/** Choose whether alerts cover only the commute or all departures, with a line explaining what each means. */
export default function AlertScope({ onlyMine, onChange, title = "Få varsler for" }: { onlyMine: boolean; onChange: (onlyMine: boolean) => void; title?: string | null }) {
    return (
        <View style={{ gap: 10 }}>
            {title ? <Text style={styles.label}>{title}</Text> : null}
            <Segmented options={["Din pendling", "Alle avganger"]} selectedIndex={onlyMine ? 0 : 1} onChange={(i) => onChange(i === 0)} label={title ?? "Få varsler for"} />
            <Text style={styles.body}>
                {onlyMine
                    ? "Du får bare varsler om forsinkelser og innstillinger på avgangene i ruten din."
                    : "Du får varsler om alle fergeavganger, og om buss og hurtigbåt i ruten din."}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    label: { fontSize: 14, fontWeight: "700", color: Palette.secondary },
    body: { fontSize: 15, lineHeight: 21, color: Palette.secondary },
});
