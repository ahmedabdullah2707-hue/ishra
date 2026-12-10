/** الحلقة والعداد (نفس Ring و CountUp بالموقع) */
import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming, useAnimatedReaction, runOnJS } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { T } from "./T";
import { useTheme } from "@/theme/theme";

const ACircle = Animated.createAnimatedComponent(Circle);
const EASE = Easing.bezier(0.22, 1, 0.36, 1);

export function Ring({ value, max, size = 64, label, labelSize = 12, display }: { value: number; max: number; size?: number; label?: string; labelSize?: number; display?: boolean }) {
  const { c } = useTheme();
  const r = 26, len = 2 * Math.PI * r, p = Math.min(1, value / Math.max(1, max));
  const off = useSharedValue(len);
  useEffect(() => {
    off.value = withTiming(len * (1 - p), { duration: 1000, easing: EASE });
  }, [p, len, off]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: off.value }));
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg viewBox="0 0 64 64" width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={32} cy={32} r={r} fill="none" stroke={c.cream2} strokeWidth={6} />
        <ACircle cx={32} cy={32} r={r} fill="none" stroke={c.gold2} strokeWidth={6} strokeLinecap="round" strokeDasharray={len} animatedProps={props} />
      </Svg>
      <T size={labelSize} w={700} display={display} lh={1.2}>{label ?? `${Math.round(p * 100)}٪`}</T>
    </View>
  );
}

/** عداد يصعد من صفر (الأرقام إنگليزية مثل الموقع) */
export function CountUp({ value, duration = 1100 }: { value: number; duration?: number }) {
  const v = useSharedValue(0);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    v.value = withTiming(value, { duration, easing: EASE });
  }, [value, duration, v]);
  useAnimatedReaction(() => Math.round(v.value), (n, prev) => { if (n !== prev) runOnJS(setShown)(n); });
  return <>{shown.toLocaleString("en-US")}</>;
}
