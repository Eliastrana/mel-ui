import React from "react";
import { Text, View } from "react-native";

export function WebView({ style }: any) {
  return (
    <View style={[{ minHeight: 200, alignItems: "center", justifyContent: "center", backgroundColor: "#ECF0EA" }, style]}>
      <Text style={{ color: "#5E726E" }}>Nettinnhold (vises bare på telefon)</Text>
    </View>
  );
}
export default WebView;
