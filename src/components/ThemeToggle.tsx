import { useEffect } from "react";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, Line, Mask, Rect } from "react-native-svg";
import { MOVE } from "@/theme/motion";
import { useTheme } from "@/theme/theme";
import { IconBtn } from "./ui";

/** الشمس/القمر (نفس SunMoon بالموقع) */
export function SunMoon({ dark, size = 22, color }: { dark: boolean; size?: number; color: string }) {
  const r = useSharedValue(dark ? 40 : 90);
  useEffect(() => { r.value = withTiming(dark ? 40 : 90, MOVE); }, [dark, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <Animated.View style={st}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
        <Defs>
          <Mask id="moon-bite">
            <Rect x={0} y={0} width={24} height={24} fill="white" />
            <Circle r={9} fill="black" cx={dark ? 17 : 32} cy={dark ? 7 : -6} />
          </Mask>
        </Defs>
        <Circle cx={12} cy={12} r={dark ? 8.5 : 4.5} fill={color} stroke="none" mask="url(#moon-bite)" />
        {!dark && [0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <Line key={a} x1={12} y1={2.5} x2={12} y2={4.5} transform={`rotate(${a} 12 12)`} />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** زر التبديل السريع بين النهاري والليلي */
export function ThemeToggle({ dark: onDark }: { dark?: boolean }) {
  const { mode, setPref, c } = useTheme();
  const isDark = mode === "dark";
  return (
    <IconBtn dark={onDark} label={isDark ? "الوضع النهاري" : "الوضع الليلي"} onPress={() => setPref(isDark ? "light" : "dark")}>
      <SunMoon dark={isDark} color={onDark ? "#fff" : c.ink} />
    </IconBtn>
  );
}
