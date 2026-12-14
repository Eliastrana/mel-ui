import React from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { Easing, FadeInDown } from "react-native-reanimated";

/** Fades a block in while it rises a few points. `delay` staggers blocks that appear together. */
export default function Reveal({ delay = 0, style, children }: { delay?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
    return (
        <Animated.View entering={FadeInDown.duration(520).delay(delay).easing(Easing.out(Easing.cubic)).withInitialValues({ opacity: 0, transform: [{ translateY: 18 }] })} style={style}>
            {children}
        </Animated.View>
    );
}
