/** شريط لوحة التاجر التحتاني: ٥ أقسام، والتجويف والكرة المرجانية تنسحب للقسم الفعّال (نفس DashTabs بالموقع) */
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, View, type ViewStyle } from "react-native";
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { BellIcon, GiftIcon, GridIcon, StoreIcon, UsersIcon } from "./Icons";
import { T } from "./T";
import { useTheme } from "@/theme/theme";

export const DASH_TABS = [
  { key: "index", label: "الرئيسية", Icon: StoreIcon },
  { key: "card", label: "البطاقة", Icon: GiftIcon },
  { key: "messages", label: "الرسائل", Icon: BellIcon },
  { key: "customers", label: "الزبائن", Icon: UsersIcon },
  { key: "more", label: "المزيد", Icon: GridIcon },
] as const;

const H = 68;
const BALL = 54;
const PADX = 14;

function notchPath(w: number, h: number, cx: number) {
  "worklet";
  const r = 22, half = 54, depth = 42;
  if (w <= 0) return "M0 0";
  const L = Math.max(r, cx - half);
  const R = Math.min(w - r, cx + half);
  return `M${r},0 L${L},0 C${cx - 30},0 ${cx - 34},${depth} ${cx},${depth} C${cx + 34},${depth} ${cx + 30},0 ${R},0 L${w - r},0 Q${w},0 ${w},${r} L${w},${h - r} Q${w},${h} ${w - r},${h} L${r},${h} Q0,${h} 0,${h - r} L0,${r} Q0,0 ${r},0 Z`;
}

const APath = Animated.createAnimatedComponent(Path);

export function DashDock({ idx, onPick }: { idx: number; onPick: (i: number) => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const ww = useSharedValue(0);
  const x = useSharedValue(-200);
  const first = useRef(true);
  const [k, setK] = useState(0);
  const n = DASH_TABS.length;
  // الأول على اليمين (RTL)
  const cxOf = (i: number, width: number) => width - PADX - (i + 0.5) * ((width - PADX * 2) / n);

  useEffect(() => {
    if (!w) return;
    ww.value = w;
    const cx = idx >= 0 ? cxOf(idx, w) : -200;
    if (first.current) {
      x.value = cx;
      first.current = false;
    } else {
      x.value = withSpring(cx, { stiffness: 380, damping: 32, mass: 0.8 });
      setK((v) => v + 1);
      if (Platform.OS !== "web") Haptics.selectionAsync();
    }
  }, [idx, w]); // eslint-disable-line react-hooks/exhaustive-deps

  const pathProps = useAnimatedProps(() => ({ d: notchPath(ww.value, H, x.value) }));
  const ballSt = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - BALL / 2 }] }));
  const Active = idx >= 0 ? DASH_TABS[idx].Icon : null;

  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 12, right: 12, bottom: 12 + insets.bottom, alignItems: "center", zIndex: 30 }}>
      <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={{ width: "100%", maxWidth: 520, height: H, direction: "ltr" } as ViewStyle}>
        {w > 0 && (
          <Svg width={w} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "drop-shadow(0px 16px 26px rgba(0,0,0,.35))" } as object}>
            <APath animatedProps={pathProps} fill={c.dockBg} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
          </Svg>
        )}
        {w > 0 && DASH_TABS.map((t, i) => {
          const slot = (w - PADX * 2) / n;
          const on = i === idx;
          return (
            <Pressable key={t.key} onPress={() => onPick(i)} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: on }}
              style={{ position: "absolute", top: 0, bottom: 0, left: cxOf(i, w) - slot / 2, width: slot, alignItems: "center", justifyContent: "flex-end", paddingBottom: 9 }}>
              <TabIcon on={on}><t.Icon size={22} color="rgba(255,255,255,0.6)" /></TabIcon>
              <T size={11} lh={1.5} color={on ? c.coral : "rgba(255,255,255,0.6)"}>{t.label}</T>
            </Pressable>
          );
        })}
        {Active && w > 0 && (
          <Animated.View pointerEvents="none" style={[{
            position: "absolute", top: -20, left: 0, width: BALL, height: BALL, borderRadius: BALL / 2, backgroundColor: c.coral, zIndex: 2,
            alignItems: "center", justifyContent: "center",
            boxShadow: "0px 10px 22px -8px rgba(242, 154, 124, .75), inset 0px 1px 0px rgba(255, 255, 255, .4)",
          } as ViewStyle, ballSt]}>
            <BallIcon key={k}><Active size={22} color={c.onCoral} /></BallIcon>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

function TabIcon({ on, children }: { on: boolean; children: React.ReactNode }) {
  const o = useSharedValue(on ? 0 : 1);
  const y = useSharedValue(on ? 10 : 0);
  useEffect(() => {
    o.value = withTiming(on ? 0 : 1, { duration: 200 });
    y.value = withTiming(on ? 10 : 0, { duration: 200 });
  }, [on, o, y]);
  const st = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }] }));
  return <Animated.View style={[{ marginBottom: 4 }, st]}>{children}</Animated.View>;
}

function BallIcon({ children }: { children: React.ReactNode }) {
  const s = useSharedValue(0.3), r = useSharedValue(-40), o = useSharedValue(0);
  useEffect(() => {
    const sp = { stiffness: 500, damping: 24 };
    s.value = withSpring(1, sp);
    r.value = withSpring(0, sp);
    o.value = withTiming(1, { duration: 150 });
  }, [s, r, o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }, { rotate: `${r.value}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}
