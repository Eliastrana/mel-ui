import React from "react";
import { Image as RNImage, StyleSheet } from "react-native";

export function Image({ source, contentFit = "cover", transition, contentPosition, cachePolicy, recyclingKey, priority, placeholder, onLoad, style, ...rest }: any) {
  const s = Array.isArray(source) ? source[0] : source;
  const resolved = typeof s === "string" ? { uri: s } : s;
  return <RNImage source={resolved} resizeMode={contentFit === "contain" ? "contain" : "cover"} style={StyleSheet.flatten(style)} onLoad={onLoad} {...rest} />;
}
Image.prefetch = async () => true;
export const ImageBackground = Image;
