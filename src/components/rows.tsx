/** صف القائمة (.mrow) والعرض اللامع (.promo) — مشتركة بين الشاشات */
import { useEffect } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { Slots } from "./Hero";
import { Press } from "./ui";
import { T } from "./T";
import { EASE, NUDGE } from "@/theme/motion";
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

/** لمعة تمر مرة كل 7 ثواني، بشريط الهدية بس */
export function Shine() {
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, overflow: "hidden", direction: "ltr" } as ViewStyle}>
      <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: 0, width: "60%", backgroundImage: "linear-gradient(105deg, transparent 20%, rgba(255, 255, 255, 0.14) 50%, transparent 80%)" } as ViewStyle, SWEEP]} />
    </View>
  );
}
const SWEEP = {
  animationName: { "0%": { transform: [{ translateX: "-120%" }] }, "20%": { transform: [{ translateX: "200%" }] }, "100%": { transform: [{ translateX: "200%" }] } },
  animationDuration: "7000ms", animationDelay: "900ms", animationIterationCount: "infinite", animationTimingFunction: "ease-in-out", animationFillMode: "backwards",
} as unknown as ViewStyle;

/** هدية تنتظر: هزة خفيفة كل كم ثانية. وحدة بس بالصفحة */
export function Nudge({ children }: { children: React.ReactNode }) {
  return <Animated.View style={NUDGE}>{children}</Animated.View>;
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

/** شريط تقدم (.bar) */
export function Bar({ pct, color, delay = 300 }: { pct: number; color?: string; delay?: number }) {
  const { c } = useTheme();
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(delay, withTiming(Math.max(0, Math.min(1, pct)), { duration: 720, easing: EASE.move }));
  }, [pct, delay, w]);
  const st = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ height: 8, backgroundColor: c.cream2, borderRadius: 8, overflow: "hidden" }}>
      <Animated.View style={[{ height: "100%", backgroundColor: color ?? c.forest700, borderRadius: 8 }, st]} />
    </View>
  );
}
