import React from "react";
import { Pressable, Text, View } from "react-native";

/** Native maps are not available in a browser; this shows where the pins would be. */
export default function MapView({ children, style }: any) {
  return (
    <View style={[{ minHeight: 260, backgroundColor: "#CFE6F2", flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 16, alignContent: "center", justifyContent: "center" }, style]}>
      <Text style={{ width: "100%", textAlign: "center", color: "#3F5551" }}>Kart (vises bare på telefon)</Text>
      {children}
    </View>
  );
}
export function Marker({ title, onPress, children }: any) {
  return (
    <Pressable onPress={onPress} style={{ backgroundColor: "#fff", borderRadius: 999, padding: 8 }}>
      {children ?? <Text>📍 {title}</Text>}
    </Pressable>
  );
}
export const PROVIDER_GOOGLE = "google";
