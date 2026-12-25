/** الحلقة والعداد (نفس Ring و CountUp بالموقع) */
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { T } from "./T";
import { EASE } from "@/theme/motion";
import { useTheme } from "@/theme/theme";

const ACircle = Animated.createAnimatedComponent(Circle);

export function Ring({ value, max, size = 64, label, labelSize = 12, display }: { value: number; max: number; size?: number; label?: string; labelSize?: number; display?: boolean }) {
  const { c } = useTheme();
  const r = 26, len = 2 * Math.PI * r, p = Math.min(1, value / Math.max(1, max));
  const off = useSharedValue(len);
  useEffect(() => {
    off.value = withTiming(len * (1 - p), { duration: 800, easing: EASE.move });
  }, [p, len, off]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: off.value }));
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg viewBox="0 0 64 64" width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={32} cy={32} r={r} fill="none" stroke={c.cream2} strokeWidth={6} />
        <ACircle cx={32} cy={32} r={r} fill="none" stroke={c.gold2} strokeWidth={6} strokeLinecap="round" strokeDasharray={len} animatedProps={props} />
      </Svg>
      <T size={labelSize} w={700} display={display} lh={1.2}>{label ?? `${Math.round(p * 100)}%`}</T>
    </View>
  );
}

/**
 * عداد يصعد من آخر رقم للرقم الجديد (الأرقام إنگليزية مثل الموقع).
 * يشتغل على خيط JS بـ requestAnimationFrame حتى يوصل للرقم الصحيح دائماً
 * (النسخة القديمة كانت تعتمد على useAnimatedReaction وأحياناً توقف قبل الرقم الأخير).
 */
export function CountUp({ value, duration = 700 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(0);
  const cur = useRef(0);
  useEffect(() => {
    // يبدي من قريب مو من الصفر: يبين إنه تحدّث بدون ما يلف كل الأرقام
    const from = cur.current || Math.floor(value * 0.6);
    if (from === value) { cur.current = value; setShown(value); return; }
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - t0) / duration);
      const e = 1 - Math.pow(1 - t, 4); // قريب من bezier(.22,1,.36,1)
      const n = t >= 1 ? value : Math.round(from + (value - from) * e);
      if (n !== cur.current) { cur.current = n; setShown(n); }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{shown.toLocaleString("en-US")}</>;
}
