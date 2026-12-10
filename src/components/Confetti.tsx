/**
 * قصاصات الاحتفال (بدل canvas-confetti بالموقع): ثلاث دفعات — من الوسط ثم من الجانبين.
 * كل قصاصة تنطلق بسرعة وتبطأ وتنزل بالجاذبية وتدور وتختفي.
 */
import { useEffect, useMemo } from "react";
import { AccessibilityInfo, useWindowDimensions, View, type ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

type Shot = { n: number; angle: number; spread: number; v: number; ox: number; oy: number; delay: number };
type P = { x0: number; y0: number; vx: number; vy: number; rot: number; spin: number; w: number; h: number; color: string; round: boolean; delay: number; wob: number };

export function Confetti({ fire, colors }: { fire: number; colors: string[] }) {
  if (!fire) return null;
  return <Burst key={fire} colors={colors} />;
}

function Burst({ colors }: { colors: string[] }) {
  const { width: W, height: H } = useWindowDimensions();
  const t = useSharedValue(0);
  const parts = useMemo(() => {
    const shots: Shot[] = [
      { n: 90, angle: 90, spread: 75, v: 42, ox: 0.5, oy: 0.35, delay: 0 },
      { n: 60, angle: 60, spread: 60, v: 45, ox: 0, oy: 0.6, delay: 250 },
      { n: 60, angle: 120, spread: 60, v: 45, ox: 1, oy: 0.6, delay: 400 },
    ];
    const out: P[] = [];
    for (const s of shots) {
      for (let i = 0; i < s.n; i++) {
        const a = ((s.angle + (Math.random() - 0.5) * s.spread) * Math.PI) / 180;
        const v = s.v * (0.5 + Math.random() * 0.5) * 9;
        out.push({
          x0: s.ox * W, y0: s.oy * H, vx: Math.cos(a) * v, vy: -Math.sin(a) * v,
          rot: Math.random() * 360, spin: (Math.random() - 0.5) * 900, w: 6 + Math.random() * 4, h: 4 + Math.random() * 6,
          color: colors[Math.floor(Math.random() * colors.length)], round: Math.random() < 0.3, delay: s.delay, wob: Math.random() * 6,
        });
      }
    }
    return out;
  }, [W, H, colors]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => {
      if (!r) t.value = withTiming(1, { duration: 3000, easing: Easing.linear });
    });
  }, [t]);

  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: W, height: H, zIndex: 100, direction: "ltr" } as ViewStyle}>
      {parts.map((p, i) => <Bit key={i} p={p} t={t} />)}
    </View>
  );
}

function Bit({ p, t }: { p: P; t: SharedValue<number> }) {
  const st = useAnimatedStyle(() => {
    const ms = t.value * 3000 - p.delay;
    if (ms <= 0) return { opacity: 0 };
    const s = ms / 1000;
    // سرعة تتناقص (مثل decay) + جاذبية
    const k = 2.2;
    const drift = (1 - Math.exp(-k * s)) / k;
    const x = p.x0 + p.vx * drift + Math.sin(s * 6 + p.wob) * 6;
    const y = p.y0 + p.vy * drift + 260 * s * s;
    const o = s > 1.8 ? Math.max(0, 1 - (s - 1.8) / 0.8) : 1;
    return { opacity: o, transform: [{ translateX: x }, { translateY: y }, { rotate: `${p.rot + p.spin * s}deg` }, { scaleY: Math.cos(s * 8 + p.wob) }] };
  });
  return <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: p.w, height: p.round ? p.w : p.h, borderRadius: p.round ? 99 : 1, backgroundColor: p.color }, st]} />;
}
