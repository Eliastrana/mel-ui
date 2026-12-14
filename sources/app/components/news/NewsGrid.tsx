import React from "react";
import { View } from "react-native";
import NewsCard, { type NewsCardData } from "./NewsCard";

/** Lays cards out in 1–3 columns depending on the available width. Non-scrolling: put it inside a ScrollView. */
export default function NewsGrid({ items, width }: { items: NewsCardData[]; width: number }) {
    const cols = width >= 900 ? 3 : width >= 600 ? 2 : 1;
    const gap = 16;
    return (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap }}>
            {items.map((n) => (
                <View key={n._id} style={{ width: cols === 1 ? "100%" : (width - gap * (cols - 1)) / cols }}>
                    <NewsCard nyhet={n} />
                </View>
            ))}
        </View>
    );
}
