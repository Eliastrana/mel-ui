import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Palette } from "@/constants/theme";
import dayjs from "@/utils/dayjsConfig";
import { Tappable } from "@/components/ui/kit";

/** A date and time: the native compact picker on iOS, the date then time dialogs on Android. */
export default function DateTimeField({ label, value, onChange, minimumDate, dateOnly }: { label: string; value: Date; onChange: (d: Date) => void; minimumDate?: Date; /** Just the day, no time. */ dateOnly?: boolean }) {
    const openAndroid = () => {
        DateTimePickerAndroid.open({
            value, mode: "date", minimumDate,
            onChange: (e, d) => {
                if (e.type !== "set" || !d) return;
                if (dateOnly) { onChange(d); return; }
                DateTimePickerAndroid.open({
                    value: d, mode: "time", is24Hour: true,
                    onChange: (e2, t) => {
                        if (e2.type !== "set" || !t) return;
                        const next = new Date(d);
                        next.setHours(t.getHours(), t.getMinutes(), 0, 0);
                        onChange(next);
                    },
                });
            },
        });
    };
    return (
        <View style={styles.row}>
            <Text style={styles.label}>{label}</Text>
            {Platform.OS === "ios" ? (
                <DateTimePicker value={value} mode={dateOnly ? "date" : "datetime"} display="compact" minimumDate={minimumDate} minuteInterval={5} locale="nb-NO" accentColor={Palette.accent} onChange={(_, d) => d && onChange(d)} />
            ) : (
                <Tappable onPress={openAndroid} accessibilityRole="button"><Text style={styles.value}>{dayjs(value).format(dateOnly ? "D. MMM YYYY" : "D. MMM YYYY HH:mm")}</Text></Tappable>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
    label: { fontSize: 16, color: Palette.ink },
    value: { fontSize: 16, fontWeight: "600", color: Palette.accent },
});
