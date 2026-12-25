import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import type { Mode } from "@/theme/tokens";
import { SectorIcon, type Sector } from "./Sector";
import { E, seg } from "./timeline";

/** ٥ خانات تنط عليها نقطة الحبر، والخامسة (نص الشاشة) تصير طبّاگة المحفظة */
const LAND = [[-38, 350], [-114, 210], [0, 140], [114, 70], [0, 0]] as const;
const START = 0.18;
const HOP = [0.42, 0.3, 0.28, 0.26, 0.25];
const AT = HOP.map((_, i) => START + HOP.slice(0, i + 1).reduce((a, b) => a + b, 0));

/** أوقات الافتتاحية بالثواني */
export const T0 = AT[4];
export const PRESS = T0 + 1.85;
export const OPEN = PRESS + 0.16;
export const INTRO_END = OPEN + 1.95;

/**
 * أرضية الافتتاحية: بالنهار كريمية مثل أيقونة التطبيق، وبالليل بترولية والشعار داخل دائرة كريمية (حتى ما تبهر العين).
 * نفس الألوان لازم تكون بـ expo-splash-screen داخل app.json.
 */
export const LAUNCH: Record<Mode, { bg: ViewStyle; slot: string; word: string; wordDy: number; plate: string | null }> = {
  light: { bg: { backgroundColor: "#f4f2ee" }, slot: "#163a44", word: "#163a44", wordDy: 0, plate: null },
  dark: { bg: { backgroundColor: "#153842", backgroundImage: "radial-gradient(circle at 50% 46%, #1f4c57 0%, #153842 55%, #0e2830 100%)" } as ViewStyle, slot: "#dceef0", word: "#ffffff", wordDy: 130, plate: "#f6e9e0" },
};
/** نصف قطر الدائرة الكريمية حول الشعار */
export const PLATE_R = 106;

export const starPath = (r: number) =>
  `M0 ${-r}L${r * 0.3} ${-r * 0.36}L${r} ${-r * 0.3}L${r * 0.46} ${r * 0.16}L${r * 0.62} ${r * 0.84}L0 ${r * 0.48}L${-r * 0.62} ${r * 0.84}L${-r * 0.46} ${r * 0.16}L${-r} ${-r * 0.3}L${-r * 0.3} ${-r * 0.36}Z`;

/** ختم دائري: نجمة، أو علامة مجال (مطعم، مقهى، عيادة…) */
export function Stamp({ size, color, ink = "#3a160a", icon }: { size: number; color: string; ink?: string; icon?: Sector }) {
  if (icon) {
    return (
      <View style={{ width: size, height: size, borderRadius: size, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
        <SectorIcon name={icon} size={size * 0.58} color={ink} />
      </View>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="-20 -20 40 40">
      <Circle r={20} fill={color} />
      <Path d={starPath(9.5)} fill={ink} />
    </Svg>
  );
}

/** خلفية الافتتاحية: خانات منقطة، أختام، ونقطة الحبر. g = مقياس لوحة 390×844 */
export function InkTrail({ t, w, h, g, slot }: { t: SharedValue<number>; w: number; h: number; g: number; slot: string }) {
  const slots = useAnimatedStyle(() => ({ opacity: 0.17 * seg(t.get(), 0, 0.5, E.outSoft) - 0.1 * seg(t.get(), T0 + 0.05, 0.5, E.outSoft) }));
  const ball = useAnimatedStyle(() => {
    const x = t.get();
    let px = 0;
    let py = 0;
    for (let i = 0; i < 5; i++) {
      const s = AT[i] - HOP[i];
      if (x < s) break;
      const p = seg(x, s, HOP[i], i === 0 ? E.in : E.sine);
      const fx = i ? LAND[i - 1][0] : 0;
      const fy = i ? LAND[i - 1][1] : 0;
      px = fx + (LAND[i][0] - fx) * p;
      py = fy + (LAND[i][1] - fy) * p - (i ? 216 * p * (1 - p) : 0);
    }
    return { opacity: x < T0 + 0.02 ? 1 : 0, transform: [{ translateX: px * g }, { translateY: py * g }] };
  });
  const cols = Math.ceil(w / (76 * g) / 2) + 1;
  const rows = Math.ceil(h / (70 * g) / 2) + 1;
  const dots: [number, number][] = [];
  for (let j = -rows; j <= rows; j++) for (let i = -cols; i <= cols; i++) dots.push([i * 76 + (j % 2 ? 38 : 0), j * 70]);
  const R = 34 * g;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { direction: "ltr" }]}>
      <Animated.View style={[StyleSheet.absoluteFill, slots]}>
        <Svg width={w} height={h} viewBox={`${-w / 2 / g} ${-h / 2 / g} ${w / g} ${h / g}`}>
          {dots.map(([x, y]) => <Circle key={`${x},${y}`} cx={x} cy={y} r={24} fill="none" stroke={slot} strokeWidth={1.5} strokeDasharray="4 5" />)}
        </Svg>
      </Animated.View>
      {[0, 1, 2, 3].map((i) => <Print key={i} i={i} t={t} cx={w / 2} cy={h / 2} g={g} />)}
      <Animated.View style={[{ position: "absolute", left: w / 2 - R, top: h / 2 - R }, ball]}>
        <Svg width={2 * R} height={2 * R} viewBox="-34 -34 68 68">
          <Defs>
            <RadialGradient id="ink-glow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#f29a7c" stopOpacity={0.6} />
              <Stop offset="1" stopColor="#f29a7c" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle r={34} fill="url(#ink-glow)" />
          <Circle r={8.3} fill="#f29a7c" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** الأختام الأربعة من أربع مجالات مختلفة */
const PRINTS: Sector[] = ["food", "cafe", "clinic", "salon"];

function Print({ i, t, cx, cy, g }: { i: number; t: SharedValue<number>; cx: number; cy: number; g: number }) {
  const st = useAnimatedStyle(() => {
    const x = t.get();
    const p = seg(x, AT[i] - 0.02, 0.26, E.hit);
    return { opacity: Math.max(0, Math.min(1, p * 2)) * (1 - seg(x, T0 + 0.05, 0.5, E.outSoft)), transform: [{ scale: 1.6 - 0.6 * p }, { rotate: `${-30 * (1 - p)}deg` }] };
  });
  const ring = useAnimatedStyle(() => {
    const p = seg(t.get(), AT[i], 0.6, E.outSoft);
    return { opacity: p > 0 ? 0.9 * (1 - p) : 0, transform: [{ scale: 1 + 1.3 * p }] };
  });
  const s = 48 * g;
  const at: ViewStyle = { position: "absolute", left: cx + LAND[i][0] * g - s / 2, top: cy + LAND[i][1] * g - s / 2, width: s, height: s };
  return (
    <>
      <Animated.View style={[at, { borderRadius: s, borderWidth: 2, borderColor: "#f29a7c" }, ring]} />
      <Animated.View style={[at, st]}><Stamp size={s} color="#f29a7c" icon={PRINTS[i]} /></Animated.View>
    </>
  );
}

/** ثلاث دوائر تكبر من الطبّاگة: ظل مرجاني، مرجاني، ثم لون الشاشة */
export function Reveal({ t, x, y, w, h, sky }: { t: SharedValue<number>; x: number; y: number; w: number; h: number; sky: string }) {
  const R = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 4;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { direction: "ltr" }]}>
      <Disc t={t} at={0} dur={0.72} max={1.15} color="rgba(242,154,124,0.34)" x={x} y={y} r={R} />
      <Disc t={t} at={0.04} dur={0.74} max={1.05} color="#f29a7c" x={x} y={y} r={R} />
      <Disc t={t} at={0.08} dur={0.76} max={1} color={sky} x={x} y={y} r={R} />
    </View>
  );
}

function Disc({ t, at, dur, max, color, x, y, r }: { t: SharedValue<number>; at: number; dur: number; max: number; color: string; x: number; y: number; r: number }) {
  const st = useAnimatedStyle(() => {
    const p = seg(t.get(), OPEN + at, dur, E.in);
    return { opacity: p > 0 ? 1 : 0, transform: [{ scale: Math.max(0.001, p * max) }] };
  });
  return <Animated.View style={[{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: r, backgroundColor: color }, st]} />;
}
