/**
 * الشريط السفلي بفتحة سائلة (نفس Dock بالموقع):
 * الفتحة بالشريط تنسحب مثل السائل للتبويب المختار، والكرة الذهبية تطفر فوقها وتحمل الأيقونة.
 * الحساب كله بإحداثيات فعلية (direction: ltr) حتى يطلع نفس الشي بالآيفون والويب.
 */
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, View, type ViewStyle } from "react-native";
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { GiftIcon, UserIcon, WalletIcon } from "./Icons";
import { T } from "./T";
import { useTheme } from "@/theme/theme";

export type DockTab = { key: string; label: string; Icon: typeof WalletIcon };
export const CUSTOMER_TABS: DockTab[] = [
  { key: "index", label: "بطاقاتي", Icon: WalletIcon },
  { key: "rewards", label: "مكافآتي", Icon: GiftIcon },
  { key: "profile", label: "حسابي", Icon: UserIcon },
];

const H = 76;
const R = 24;
const NOTCH = 38;
const DEPTH = 34;
const PAD = 22;

function barPath(w: number, cx: number) {
  "worklet";
  const a = Math.max(R + NOTCH, Math.min(w - R - NOTCH, cx));
  return (
    `M ${R} 0 H ${a - NOTCH} C ${a - NOTCH + 14} 0 ${a - 26} ${DEPTH} ${a} ${DEPTH} ` +
    `C ${a + 26} ${DEPTH} ${a + NOTCH - 14} 0 ${a + NOTCH} 0 H ${w - R} A ${R} ${R} 0 0 1 ${w} ${R} V ${H - R} ` +
    `A ${R} ${R} 0 0 1 ${w - R} ${H} H ${R} A ${R} ${R} 0 0 1 0 ${H - R} V ${R} A ${R} ${R} 0 0 1 ${R} 0 Z`
  );
}

const APath = Animated.createAnimatedComponent(Path);
const SP = { stiffness: 380, damping: 32, mass: 0.9 };

export function Dock({ tabs, idx, onPick }: { tabs: DockTab[]; idx: number; onPick: (i: number) => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const cx = useSharedValue(0);
  const ww = useSharedValue(0);
  const first = useRef(true);
  const [bounce, setBounce] = useState(0);
  const enter = useSharedValue(120);

  const xOf = (i: number, width: number) => width - PAD - (i + 0.5) * ((width - PAD * 2) / tabs.length);

  useEffect(() => {
    enter.value = withSpring(0, { stiffness: 300, damping: 30 });
  }, [enter]);

  useEffect(() => {
    if (!w) return;
    ww.value = w;
    const x = xOf(idx, w);
    if (first.current) {
      cx.value = x;
      first.current = false;
    } else {
      cx.value = withSpring(x, SP);
      setBounce((b) => b + 1);
      if (Platform.OS !== "web") Haptics.selectionAsync();
    }
  }, [idx, w]); // eslint-disable-line react-hooks/exhaustive-deps

  const pathProps = useAnimatedProps(() => ({ d: ww.value ? barPath(ww.value, cx.value) : "M0 0" }));
  const orbSt = useAnimatedStyle(() => ({ transform: [{ translateX: cx.value - 28 }] }));
  const lblSt = useAnimatedStyle(() => ({ transform: [{ translateX: cx.value - 60 }] }));
  const navSt = useAnimatedStyle(() => ({ transform: [{ translateY: enter.value }] }));

  const Active = tabs[idx]?.Icon ?? tabs[0].Icon;

  return (
    <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingBottom: 10 + insets.bottom, alignItems: "center" }, navSt]}>
      <View
        onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}
        style={{ width: "100%", maxWidth: 452, height: H, direction: "ltr" } as ViewStyle}
      >
        {w > 0 && (
          <Svg width={w} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "drop-shadow(0px 14px 24px rgba(0,0,0,0.35))" } as object}>
            <APath animatedProps={pathProps} fill={c.dockBg} stroke={c.dockStroke} strokeWidth={1} />
          </Svg>
        )}

        {/* الأزرار: نفس توزيع الشبكة بالموقع، الأول على اليمين */}
        {w > 0 && tabs.map((t, i) => {
          const slot = (w - PAD * 2) / tabs.length;
          const on = i === idx;
          return (
            <Pressable
              key={t.key}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityState={{ selected: on }}
              onPress={() => onPick(i)}
              style={{ position: "absolute", top: 0, bottom: 0, left: xOf(i, w) - slot / 2, width: slot, alignItems: "center", justifyContent: "center", gap: 2 }}
            >
              {({ pressed }) => (
                <View style={{ alignItems: "center", gap: 2, transform: [{ scale: pressed ? 0.8 : 1 }], opacity: on ? 0 : 1 }}>
                  <t.Icon size={24} color="rgba(255,255,255,0.55)" />
                  <T size={11} w={600} lh={1.4} color="rgba(255,255,255,0.55)">{t.label}</T>
                </View>
              )}
            </Pressable>
          );
        })}

        {w > 0 && (
          <Animated.View pointerEvents="none" style={[{
            position: "absolute", left: 0, top: -22, width: 56, height: 56, borderRadius: 28, backgroundColor: c.gold2,
            alignItems: "center", justifyContent: "center",
            boxShadow: "0px 10px 22px -6px rgba(201, 148, 74, 0.7), inset 0px -3px 0px rgba(0, 0, 0, 0.08)",
          } as ViewStyle, orbSt]}>
            <OrbIcon key={bounce} first={bounce === 0}><Active active size={26} color={c.forest950} /></OrbIcon>
          </Animated.View>
        )}
        {w > 0 && (
          <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, bottom: 10, width: 120, alignItems: "center" }, lblSt]}>
            <FadeUp key={bounce} first={bounce === 0}>
              <T size={11} w={700} lh={1.4} color={c.gold2}>{tabs[idx]?.label}</T>
            </FadeUp>
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}

function OrbIcon({ children, first }: { children: React.ReactNode; first: boolean }) {
  const y = useSharedValue(14), s = useSharedValue(0.6), r = useSharedValue(-25);
  useEffect(() => {
    const sp = { stiffness: 520, damping: 18 };
    y.value = withDelay(60, withSpring(0, sp));
    s.value = withDelay(60, withSpring(1, sp));
    r.value = withDelay(60, withSpring(0, sp));
  }, [first, y, s, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { scale: s.value }, { rotate: `${r.value}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

function FadeUp({ children }: { children: React.ReactNode; first: boolean }) {
  const o = useSharedValue(0), y = useSharedValue(6);
  useEffect(() => {
    o.value = withDelay(120, withTiming(1, { duration: 220 }));
    y.value = withDelay(120, withSpring(0, { stiffness: 300, damping: 24 }));
  }, [o, y]);
  const st = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}
