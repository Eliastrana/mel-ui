import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ColorValue } from "react-native";

export default function ForwardArrow({ size, color }: { size: number; color: ColorValue }) {
    return <MaterialIcons name="arrow-forward" size={size} color={color} accessible={false} />;
}
