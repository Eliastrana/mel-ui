import React from "react";
import { StyleSheet, View } from "react-native";

export function LinearGradient({ colors, locations, start, end, style, children, ...rest }: any) {
  const angle = start && end ? (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI + 90 : 180;
  const stops = colors.map((c: string, i: number) => (locations ? `${c} ${locations[i] * 100}%` : c)).join(", ");
  return <View {...rest} style={[StyleSheet.flatten(style), { backgroundImage: `linear-gradient(${angle}deg, ${stops})` } as any]}>{children}</View>;
}
