import React from "react";
import { Platform, type OpaqueColorValue } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolView, type SymbolViewProps } from "expo-symbols";

type Props = {
    /** SF Symbol name, used on iOS. */
    sf: SymbolViewProps["name"];
    /** MaterialIcons name, used on Android and web. */
    material: React.ComponentProps<typeof MaterialIcons>["name"];
    size?: number;
    color: string | OpaqueColorValue;
    /** SF Symbol weight (iOS only). */
    weight?: SymbolViewProps["weight"];
};

/** Native SF Symbol on iOS, MaterialIcons everywhere else. */
export default function Glyph({ sf, material, size = 20, color, weight }: Props) {
    if (Platform.OS === "ios") {
        return <SymbolView name={sf} size={size} tintColor={color as string} resizeMode="scaleAspectFit" weight={weight} style={{ width: size, height: size }} />;
    }
    return <MaterialIcons name={material} size={size} color={color} />;
}
