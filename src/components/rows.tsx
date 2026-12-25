/** صف القائمة (.mrow) والعرض اللامع (.promo) — مشتركة بين الشاشات */
import { useEffect, useState } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { Slots } from "./Hero";
import { Press } from "./ui";
import { T } from "./T";
import { useTheme } from "@/theme/theme";

export function MRow({ children, onPress, style, unread }: { children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; unread?: boolean }) {
  const { c } = useTheme();
  void unread;
  return (
    <Press onPress={onPress} scale={0.985} style={[{
      flexDirection: "row", alignItems: "center", gap: 14, padding: 12, backgroundColor: c.paper, borderRadius: 20,
      boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}`,
    } as ViewStyle, style]}>
      {children}
    </Press>
  );
}

export function Thumb({ bg, children, size = 64 }: { bg: string; children: React.ReactNode; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: 16, alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0, ...(bg.includes("gradient") ? { backgroundImage: bg } : { backgroundColor: bg }) } as ViewStyle}>
      {children}
    </View>
  );
}

/** عنوان الصف، مع نقطة ذهبية إذا مو مقروء */
export function RowTitle({ children, unread }: { children: React.ReactNode; unread?: boolean }) {
  const { c } = useTheme();
  return (
    <T w={700} lh={1.5}>
      {children}
      {unread ? <T color={c.gold}> ●</T> : null}
    </T>
  );
}

/** لمعة تمر على البطاقة (.shine) */
export function Shine() {
  const [w, setW] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (!w) return;
    x.value = -2.25 * w;
    x.value = withRepeat(withTiming(0.75 * w, { duration: 3200, easing: Easing.bezier(0.22, 1, 0.36, 1) }), -1, false);
  }, [w, x]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View pointerEvents="none" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, overflow: "hidden", direction: "ltr" } as ViewStyle}>
      {w > 0 && (
        <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: 0, width: w * 2.5, backgroundImage: "linear-gradient(105deg, transparent 40%, rgba(255, 255, 255, 0.16) 50%, transparent 60%)" } as ViewStyle, st]} />
      )}
    </View>
  );
}

/** حركة الهدية فوق العرض: تتمايل وتطفر، وتعيد كل ٣٫٤ ثانية */
export function Wobble({ children }: { children: React.ReactNode }) {
  const r = useSharedValue(0), y = useSharedValue(0);
  useEffect(() => {
    const step = 2400 / 3, ease = Easing.inOut(Easing.ease);
    r.value = withRepeat(withSequence(withTiming(-8, { duration: step, easing: ease }), withTiming(6, { duration: step, easing: ease }), withTiming(0, { duration: step, easing: ease }), withDelay(1000, withTiming(0, { duration: 0 }))), -1);
    y.value = withRepeat(withSequence(withTiming(-6, { duration: 1200, easing: ease }), withTiming(0, { duration: 1200, easing: ease }), withDelay(1000, withTiming(0, { duration: 0 }))), -1);
  }, [r, y]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

/** بطاقة العرض (.promo): بترولي بنقشة الخانات، و gift = عنابي للهدايا الجاهزة */
export function Promo({ children, deco, shine, onPress, decoDim, gift }: { gift?: boolean; children: React.ReactNode; deco?: React.ReactNode; shine?: boolean; onPress?: () => void; decoDim?: boolean }) {
  const { c, mode } = useTheme();
  const body = (
    <View style={{
      overflow: "hidden", borderRadius: 24, padding: 20, paddingEnd: 84, minHeight: 150, justifyContent: "center", gap: 4,
      backgroundImage: gift ? c.gift : c.hero, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.dockStroke}`,
    } as ViewStyle}>
      {!gift && <Slots opacity={0.12} />}
      {shine && <Shine />}
      {children}
      {deco != null && (
        <View pointerEvents="none" style={{ position: "absolute", end: 10, bottom: 8, opacity: mode === "dark" || decoDim ? 0.55 : 0.85, filter: "drop-shadow(0px 6px 12px rgba(0,0,0,0.25))" } as ViewStyle}>
          {deco}
        </View>
      )}
    </View>
  );
  return onPress ? <Press onPress={onPress} scale={0.98}>{body}</Press> : body;
}

/** بطاقة رقم (.kpi) */
export function Kpi({ v, l, color, dark, children, style }: { v: React.ReactNode; l: React.ReactNode; color?: string; dark?: boolean; children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View style={[{
      flex: 1, borderRadius: 22, paddingVertical: 16, paddingHorizontal: 18, overflow: "hidden",
      ...(dark ? { backgroundImage: c.hero, boxShadow: c.shadow } : { backgroundColor: c.paper, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` }),
    } as ViewStyle, style]}>
      <T size={30} w={700} lh={1.2} color={color ?? (dark ? "#fff" : c.ink)} style={{ fontVariant: ["tabular-nums"] }}>{v}</T>
      <T size={13} color={dark ? "rgba(255,255,255,0.7)" : c.ink2}>{l}</T>
      {children}
    </View>
  );
}

/** شريط تقدم (.bar) يكبر بنابض */
export function Bar({ pct, color, delay = 300 }: { pct: number; color?: string; delay?: number }) {
  const { c } = useTheme();
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(delay, withSpring(Math.max(0, Math.min(1, pct)), { stiffness: 80, damping: 18 }));
  }, [pct, delay, w]);
  const st = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ height: 8, backgroundColor: c.cream2, borderRadius: 8, overflow: "hidden" }}>
      <Animated.View style={[{ height: "100%", backgroundColor: color ?? c.forest700, borderRadius: 8 }, st]} />
    </View>
  );
}
