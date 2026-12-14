import React, { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Palette } from '@/constants/theme';
import { dateLocale } from "@/lib/i18n";

export default function BirthdayField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    const [open, setOpen] = useState(false);
    const parsed = new Date(`${value}T12:00:00`);
    const date = Number.isNaN(parsed.getTime()) ? new Date(2000, 0, 1) : parsed;
    if (Platform.OS === 'web') return <TextInput accessibilityLabel="Bursdag, år-måned-dag" placeholder="ÅÅÅÅ-MM-DD" value={value} onChangeText={onChange} style={{ flex: 1, padding: 14, backgroundColor: Palette.background, borderRadius: 12, color: Palette.ink }} />;
    return <View style={{ flex: 1 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Velg bursdag" onPress={() => setOpen(!open)} style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', padding: 12, borderRadius: 12, backgroundColor: Palette.background, opacity: pressed ? 0.65 : 1 })}>
            <Text style={{ color: Palette.ink }}>{value ? date.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) : 'Velg bursdag'}</Text>
        </Pressable>
        {open && <DateTimePicker value={date} mode="date" display={Platform.OS === 'ios' ? 'compact' : 'default'} maximumDate={new Date()} themeVariant="light" accentColor={Palette.accent} onChange={(event, selected) => {
            if (Platform.OS === 'android') setOpen(false);
            if (event.type === 'set' && selected) onChange(`${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, '0')}-${String(selected.getDate()).padStart(2, '0')}`);
        }} />}
    </View>;
}
