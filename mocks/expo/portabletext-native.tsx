import React from "react";
import { Text, View } from "react-native";

export function PortableText({ value }: { value: any[] }) {
  return (
    <View style={{ gap: 12 }}>
      {(value ?? []).map((b, i) => <Text key={b?._key ?? i} style={{ fontSize: b?.style === "h2" ? 22 : 16, fontWeight: b?.style === "h2" ? "700" : "400", lineHeight: 24 }}>{b?.children?.map((c: any) => c.text).join("")}</Text>)}
    </View>
  );
}
