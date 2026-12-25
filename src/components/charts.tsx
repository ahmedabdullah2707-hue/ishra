/** رسومات لوحة التاجر (نفس charts بالموقع): مؤشر تغيّر، منحنى مساحي يشتغل باللمس، تبديل مدة، قمع، ومؤشر نصف دائري */
import { useEffect, useMemo, useState } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from "react-native-reanimated";
import Svg, { Defs, Line, LinearGradient, Path, Stop, Circle } from "react-native-svg";
import { CountUp } from "./Stats";
import { T } from "./T";
import { useTheme } from "@/theme/theme";

const fmt = (n: number) => n.toLocaleString("en-US");
const EASE = Easing.bezier(0.22, 1, 0.36, 1);

/* ---------- مؤشر التغيّر ---------- */
export function Delta({ value, suffix = "%", invert = false, onHero, size = 12, tight }: { value: number | null; suffix?: string; invert?: boolean; onHero?: boolean; size?: number; tight?: boolean }) {
  const { c } = useTheme();
  if (value === null || !Number.isFinite(value)) return null;
  const up = value >= 0;
  const good = invert ? !up : up;
  const [bg, fg] = onHero ? (good ? ["rgba(168, 226, 205, .17)", "#b4e6d3"] : ["rgba(255, 176, 122, .18)", "#ffc79f"]) : good ? [c.okBg, c.ok] : [c.dangerBg, c.danger];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 2, paddingVertical: tight ? 1 : 2, paddingHorizontal: tight ? 6 : 7, borderRadius: 999, backgroundColor: bg, alignSelf: "center" }}>
      <Svg viewBox="0 0 12 12" width={10} height={10} style={{ transform: [{ rotate: up ? "0deg" : "180deg" }] }}>
        <Path d="M6 2.5l3.5 4.5h-7z" fill={fg} />
      </Svg>
      <T size={size} w={700} color={fg} lh={1.6}>{Math.abs(Math.round(value))}{suffix}</T>
    </View>
  );
}

/* ---------- تبديل المدة ---------- */
export function RangeTabs<V extends string>({ value, options, onChange }: { value: V; options: [V, string][]; onChange: (v: V) => void }) {
  const { c } = useTheme();
  const [w, setW] = useState<number[]>([]);
  const idx = options.findIndex(([v]) => v === value);
  const left = useSharedValue(0), width = useSharedValue(0);
  // الأول على اليمين: نحسب مكان الحبة من اليمين
  useEffect(() => {
    if (w.length !== options.length || idx < 0) return;
    const off = w.slice(0, idx).reduce((a, b) => a + b + 2, 0);
    left.value = withSpring(off, { stiffness: 500, damping: 36 });
    width.value = withSpring(w[idx], { stiffness: 500, damping: 36 });
  }, [w, idx, options.length, left, width]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: -left.value }], width: width.value }));
  return (
    <View style={{ flexDirection: "row", padding: 3, borderRadius: 999, backgroundColor: c.cream2, gap: 2, alignSelf: "flex-start" }}>
      <Animated.View style={[{ position: "absolute", top: 3, bottom: 3, start: 3, borderRadius: 999, backgroundColor: c.coral }, pill]} />
      {options.map(([v, l], i) => (
        <View key={v} onLayout={(e) => { const x = e.nativeEvent.layout.width; setW((p) => { const n = [...p]; n[i] = x; return n; }); }}>
          <T size={12} w={600} onPress={() => onChange(v)} color={v === value ? c.onCoral : c.ink2} lh={1.5} style={{ paddingVertical: 6, paddingHorizontal: 11, opacity: v === value ? 1 : 0.75 }}>{l}</T>
        </View>
      ))}
    </View>
  );
}

/* ---------- منحنى مساحي ---------- */
function smooth(pts: [number, number][], lo = -Infinity, hi = Infinity) {
  if (pts.length < 2) return "";
  const cl = (y: number) => Math.min(hi, Math.max(lo, y));
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1] ?? pts[i];
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const [x3, y3] = pts[i + 2] ?? pts[i + 1];
    const t = 0.18;
    d += ` C${x1 + (x2 - x0) * t},${cl(y1 + (y2 - y0) * t)} ${x2 - (x3 - x1) * t},${cl(y2 - (y3 - y1) * t)} ${x2},${y2}`;
  }
  return d;
}

const APath = Animated.createAnimatedComponent(Path);

export function AreaChart({ data, height = 170, unit = "", tone = "light" }: { data: { label: string; value: number }[]; height?: number; unit?: string; tone?: "dark" | "light" }) {
  const { c } = useTheme();
  const color = tone === "dark" ? "#8fe0bc" : c.chart;
  const [w, setW] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const H = height, PT = 14, PB = 6;
  const W = w || 1;
  const max = Math.max(1, ...data.map((d) => d.value)) * 1.15;
  const pts = useMemo(
    () => data.map((d, i) => [W - (i / Math.max(1, data.length - 1)) * W, PT + (1 - d.value / max) * (H - PT - PB)] as [number, number]),
    [data, max, H, W],
  ); // RTL: الأحدث يسار
  const line = smooth(pts, PT, H - PB);
  const area = pts.length ? `${line} L${pts[pts.length - 1][0]},${H - PB} L${pts[0][0]},${H - PB} Z` : "";
  // تواريخ المحور موزعة بالتساوي من أول يوم لآخر يوم، حتى ما يركب واحد على الثاني
  const last = data.length - 1;
  const parts = Math.min(last, [5, 4, 3].find((k) => last % k === 0) ?? 5);
  const ticks = new Set(last > 0 ? Array.from({ length: parts + 1 }, (_, k) => Math.round((k * last) / parts)) : [0]);

  // الخط ينرسم من البداية (pathLength)
  const len = useMemo(() => pts.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0) * 1.3 + 10, [pts]);
  const draw = useSharedValue(1);
  const fade = useSharedValue(0);
  useEffect(() => {
    draw.value = 1;
    draw.value = withTiming(0, { duration: 1100, easing: EASE });
    fade.value = 0;
    fade.value = withDelay(300, withTiming(1, { duration: 800 }));
  }, [line, draw, fade]);
  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: len * draw.value }));
  const areaProps = useAnimatedProps(() => ({ opacity: fade.value }));

  const pick = (x: number) => {
    const i = Math.round(((W - x) / W) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };

  return (
    <View style={{ width: "100%", direction: "ltr" } as ViewStyle} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX)}
        onResponderRelease={() => setHover(null)}
        onResponderTerminate={() => setHover(null)}
      >
        {w > 0 && (
          <Svg width={W} height={H}>
            <Defs>
              <LinearGradient id="ag" x1="0" x2="0" y1="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity={0.35} />
                <Stop offset="1" stopColor={color} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {[0.25, 0.5, 0.75].map((f) => (
              <Line key={f} x1={0} x2={W} y1={PT + f * (H - PT - PB)} y2={PT + f * (H - PT - PB)} stroke={color} strokeOpacity={0.1} strokeDasharray="3 4" />
            ))}
            <APath d={area} fill="url(#ag)" animatedProps={areaProps} />
            <APath d={line} fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeDasharray={`${len} ${len}`} animatedProps={lineProps} />
            {hover !== null && pts[hover] && (
              <>
                <Line x1={pts[hover][0]} x2={pts[hover][0]} y1={PT} y2={H - PB} stroke={color} strokeOpacity={0.5} strokeDasharray="3 3" />
                <Circle cx={pts[hover][0]} cy={pts[hover][1]} r={5} fill="#fff" stroke={color} strokeWidth={3} />
              </>
            )}
          </Svg>
        )}
      </View>
      <View style={{ height: 18, marginTop: 4 }}>
        {w > 0 && data.map((d, i) =>
          ticks.has(i) ? (
            <XLabel key={i} x={pts[i][0]} align={i === 0 ? "end" : i === data.length - 1 ? "start" : "center"} color={tone === "dark" ? "rgba(255,255,255,0.75)" : c.ink3}>{d.label}</XLabel>
          ) : null,
        )}
      </View>
      {hover !== null && pts[hover] && (
        <View pointerEvents="none" style={{
          position: "absolute", left: pts[hover][0], top: pts[hover][1], transform: [{ translateX: "-50%" }, { translateY: "-100%" }, { translateY: -12 }],
          paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12, backgroundColor: "#fff", alignItems: "center", boxShadow: "0px 8px 20px -8px rgba(0,0,0,.4)",
        } as ViewStyle}>
          <T size={12} color="#111" lh={1.4}><T size={12} w={700} color="#111">{fmt(data[hover].value)}</T> {unit}</T>
          <T size={11} color="#777" lh={1.4}>{data[hover].label}</T>
        </View>
      )}
    </View>
  );
}

function XLabel({ x, align, color, children }: { x: number; align: "start" | "center" | "end"; color: string; children: string }) {
  const [lw, setLw] = useState(0);
  const left = align === "end" ? x - lw : align === "center" ? x - lw / 2 : x;
  return (
    <View onLayout={(e) => setLw(e.nativeEvent.layout.width)} style={{ position: "absolute", top: 0, left, opacity: lw ? 1 : 0 }}>
      <T size={11} color={color} lh={1.6} numberOfLines={1}>{children}</T>
    </View>
  );
}

/* ---------- قمع (من ختم إلى جائزة) ---------- */
export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const { c } = useTheme();
  const max = Math.max(1, steps[0]?.value ?? 1);
  const fills = [{ backgroundColor: c.sky }, { backgroundColor: c.gold2 }, { backgroundImage: `repeating-linear-gradient(-45deg, ${c.gold}, ${c.gold} 6px, ${c.gold2} 6px, ${c.gold2} 12px)` }];
  return (
    <View style={{ gap: 14, marginTop: 12 }}>
      {steps.map((s, i) => (
        <View key={s.label}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <T size={13}>{s.label}</T>
            <T size={13}><T size={13} w={700}>{fmt(s.value)}</T>{i > 0 && steps[i - 1].value > 0 ? <T size={13} tone="ink2"> · {Math.round((s.value / steps[i - 1].value) * 100)}%</T> : null}</T>
          </View>
          <View style={{ height: 12, borderRadius: 999, backgroundColor: c.cream2, overflow: "hidden", marginTop: 6 }}>
            <Grow pct={s.value / max} delay={150 * i} style={fills[i] as ViewStyle} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Grow({ pct, delay, style }: { pct: number; delay: number; style: ViewStyle }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(delay, withTiming(pct, { duration: 900, easing: EASE }));
  }, [pct, delay, w]);
  const st = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return <Animated.View style={[{ height: "100%", borderRadius: 999 }, style, st]} />;
}

/* ---------- مؤشر نصف دائري بأجزاء ---------- */
const AP = Animated.createAnimatedComponent(Path);
export function Gauge({ segments, total, caption }: { segments: { label: string; value: number; color: string }[]; total: number; caption: string }) {
  const { c } = useTheme();
  const sum = Math.max(1, segments.reduce((n, s) => n + s.value, 0));
  const R = 80, C = Math.PI * R, GAP = 4;
  let acc = 0;
  // الفاصل بين الأجزاء بس؛ آخر جزء ظاهر يوصل للنهاية (قبل كان يبقى خط رمادي صغير بالطرف)
  const lastShown = segments.reduce((k, s, i) => (s.value > 0 ? i : k), -1);
  const [w, setW] = useState(0);
  const sw = Math.min(w, 260);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ alignItems: "center", marginTop: 6 }}>
      {sw > 0 && (
        <Svg viewBox="0 0 200 112" width={sw} height={(sw * 112) / 200}>
          <Path d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke={c.cream2} strokeWidth={16} />
          {segments.map((s, i) => {
            const len = (s.value / sum) * C;
            const el = <GaugeSeg key={s.label} color={s.color} len={len} acc={acc} C={C} gap={i === lastShown ? 0 : GAP} delay={150 * i} show={s.value > 0} />;
            acc += len;
            return el;
          })}
        </Svg>
      )}
      <View style={{ position: "absolute", top: sw ? ((sw * 112) / 200) * 0.46 : 0, alignItems: "center" }}>
        <T size={13} tone="ink2">{caption}</T>
        <T display w={700} size={30} lh={1}><CountUp value={total} /></T>
      </View>
    </View>
  );
}

function GaugeSeg({ color, len, acc, C, gap, delay, show }: { color: string; len: number; acc: number; C: number; gap: number; delay: number; show: boolean }) {
  const off = useSharedValue(-acc + len);
  useEffect(() => {
    off.value = withDelay(delay, withTiming(-acc, { duration: 900, easing: EASE }));
  }, [acc, delay, off]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: off.value }));
  return <AP d="M180,100 A80,80 0 0 0 20,100" fill="none" stroke={color} strokeWidth={16} strokeDasharray={`${Math.max(0, len - gap)} ${C}`} animatedProps={props} opacity={show ? 1 : 0} />;
}
