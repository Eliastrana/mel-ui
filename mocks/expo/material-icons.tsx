import React from "react";
import { Text } from "react-native";

/** The same icons as @expo/vector-icons, drawn with the Material font. */
export default function MaterialIcons({ name, size = 24, color = "#000", style }: any) {
  return (
    <Text aria-hidden style={[{ fontFamily: "Material Symbols Outlined", fontSize: size, lineHeight: size, width: size, height: size, display: "inline-flex", justifyContent: "center", overflow: "hidden", color, textAlign: "center" }, style]}>
      {String(name).replace(/-/g, "_")}
    </Text>
  );
}
