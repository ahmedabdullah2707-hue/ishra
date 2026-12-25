/** يرسم رحلة البطاقة (lib/flight) فوق كل الشاشات: أرضية البطاقة تتمدد لمكان وجهها، ومحتواها يذوب بمحتوى الصفحة */
import { Image } from "expo-image";
import { useEffect, useRef } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { flight, useFlight, type Flight } from "@/lib/flight";
import { DUR, EASE, MOVE } from "@/theme/motion";
import { walletNote } from "@/lib/wallet-store";
import { useTheme } from "@/theme/theme";
import { Dots } from "./Hero";
import { LoyaltyCard, splitBg } from "./LoyaltyCard";

const RADIUS: Record<string, number> = { minimal: 22, ticket: 18 };

/** مدة نزول الستارة، والتنقل بين الشاشتين يصير وراها */
export const VEIL = 130;

export function CardFlight() {
  const f = useFlight();
  return f ? <Fly key={f.key} f={f} /> : null;
}

function Fly({ f }: { f: Flight }) {
  const { c } = useTheme();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const host = useRef<any>(null);
  const ox = useSharedValue(0), oy = useSharedValue(0);
  const open = f.phase === "open";
  // مكان تقريبي لحد ما الصفحة تنرسم وتعطي مكانها الحقيقي
  const guess = f.to ?? { x: f.from.x, y: Math.min(f.from.y, 74), w: f.from.w, h: 222 };
  const x = useSharedValue(guess.x), y = useSharedValue(guess.y), w = useSharedValue(guess.w), h = useSharedValue(guess.h);
  const p = useSharedValue(0);
  /** ستارة بلون الصفحة بين الشاشتين: القديمة تختفي وراها، والجديدة تبين منها */
  const veil = useSharedValue(0);
  const all = useSharedValue(1);
  const there = useRef(false), done = useRef(false);
  const landed = useRef(!open);

  const finish = () => {
    if (done.current || !there.current || !landed.current) return;
    done.current = true;
    if (!open) return flight.end(f.key);
    flight.arrive(f.key);
    veil.value = withTiming(0, { duration: DUR.quick });
    all.value = withDelay(120, withTiming(0, { duration: 160 }, () => scheduleOnRN(flight.end, f.key)));
  };

  useEffect(() => {
    host.current?.measureInWindow?.((hx: number, hy: number) => { ox.value = hx; oy.value = hy; });
    p.value = withTiming(1, MOVE);
    // آخر المنحنى أقل من بكسل، فالصفحة تبدي قبل ما يخلص. الرجوع يوصل للآخر حتى يطابق مكانها بالضبط
    const arrive = setTimeout(() => { there.current = true; finish(); }, open ? 380 : DUR.move + 20);
    const cover = withTiming(1, { duration: VEIL });
    veil.value = open ? cover : withSequence(cover, withDelay(60, withTiming(0, { duration: DUR.base })));
    // إذا الصفحة ما وصلت (نت ضعيف أو خطأ) ما نخلي البطاقة معلقة فوق الشاشة
    const t = setTimeout(() => { there.current = true; landed.current = true; finish(); }, 4000);
    return () => { clearTimeout(t); clearTimeout(arrive); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!f.to || done.current) return;
    const k = { duration: 160, easing: EASE.out };
    x.value = withTiming(f.to.x, k); y.value = withTiming(f.to.y, k); w.value = withTiming(f.to.w, k);
    h.value = withTiming(f.to.h, k);
    landed.current = true;
    finish();
  }, [f.to]); // eslint-disable-line react-hooks/exhaustive-deps

  const look = f.card.look;
  const r0 = RADIUS[look?.style ?? ""] ?? 26, rb = f.peek ? 0 : r0;
  const a = f.from;
  const box = useAnimatedStyle(() => {
    const t = p.value, mix = (from: number, to: number) => from + (to - from) * t;
    const near = open ? 1 - t : t; // كم هي قريبة من شكلها بالمحفظة
    const top = 30 + (r0 - 30) * near, bottom = rb * near;
    return {
      opacity: all.value,
      left: mix(a.x, x.value) - ox.value, top: mix(a.y, y.value) - oy.value, width: mix(a.w, w.value), height: mix(a.h, h.value),
      borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom,
    };
  });
  // محتوى المحفظة يذوب بآخر الرحلة (ويطلع بآخر الرجعة)، ومحتوى الصفحة بالعكس
  const inner = useAnimatedStyle(() => ({ opacity: interpolate(p.value, open ? [0.6, 1] : [0.35, 0.85], open ? [1, 0] : [0, 1], "clamp") }));
  const face = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0, 0.45], [1, 0], "clamp") }));
  const veilSt = useAnimatedStyle(() => ({ opacity: veil.value }));
  return (
    <View ref={host} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { zIndex: 60, direction: "ltr" } as ViewStyle]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.cream }, veilSt]} />
      <Animated.View style={[{ position: "absolute", overflow: "hidden" } as ViewStyle, look?.image ? { backgroundColor: "#000" } : splitBg(look?.bg ?? f.card.merchant.color), box]}>
        {look?.image ? <Image source={{ uri: look.image }} contentFit="cover" style={StyleSheet.absoluteFill} /> : <Dots gap={14} opacity={0.08} />}
        <Animated.View style={[{ position: "absolute", top: 0, left: 0, right: 0, direction: "rtl" } as ViewStyle, inner]}>
          <LoyaltyCard
            still name={f.card.merchant.name} color={f.card.merchant.color} logoText={f.card.merchant.logoText} stamps={f.card.stamps} stampsRequired={f.card.stampsRequired}
            rewardText={f.card.rewardText} rewardsCount={f.card.rewards} subtitle={walletNote(f.card, f.peek)} look={look}
          />
        </Animated.View>
        {f.face != null && <Animated.View style={[{ position: "absolute", top: 0, left: 0, width: f.from.w, direction: "rtl" } as ViewStyle, face]}>{f.face}</Animated.View>}
      </Animated.View>
    </View>
  );
}
