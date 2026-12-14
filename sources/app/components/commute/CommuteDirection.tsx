import type { ColorValue } from "react-native";
import ForwardArrow from "@/components/ui/ForwardArrow";
import { placeName, routeById } from "@/lib/commute";

export default function CommuteDirection({ id, size, color }: { id: string; size: number; color: ColorValue }) {
    const route = routeById(id);
    if (!route) return id;

    return <>{placeName(route.from)} <ForwardArrow size={size} color={color} /> {placeName(route.to)}</>;
}
