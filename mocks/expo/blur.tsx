import React from "react";
import { StyleSheet, View } from "react-native";

export function BlurView({ intensity = 50, tint, style, children, ...rest }: any) {
  return <View {...rest} style={[StyleSheet.flatten(style), { backdropFilter: `blur(${intensity / 4}px)`, backgroundColor: tint === "dark" ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.35)" } as any]}>{children}</View>;
}
