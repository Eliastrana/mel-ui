import React from "react";
import { Text, View } from "react-native";

export default function Tag({
                                children,
                            }: {
    children: React.ReactNode;
}) {
    return (
        <View
            style={{
                alignSelf: "flex-start",
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.22)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.18)",
            }}
        >
            <Text style={{ fontSize: 12, fontWeight: "600", opacity: 0.9 }}>{children}</Text>
        </View>
    );
}
