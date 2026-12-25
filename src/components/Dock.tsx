/**
 * الشريط السفلي للزبون والمدير: فتحة ثابتة بالنص بيها أهم زر («اعرض بطاقتي» / «اختم»)، وتبويبين على كل جهة.
 * التبويب المختار عليه حبة نحاسية تنسحب مثل السائل: الحافة القدامية تسبق والخلفية تلحگها.
 * الحساب كله بإحداثيات فعلية (direction: ltr) حتى يطلع نفس الشي بالآيفون والويب.
 */
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { BellIcon, GiftIcon, GridIcon, QrIcon, StampIcon, StoreIcon, UserIcon, UsersIcon, WalletIcon } from "./Icons";
import { T } from "./T";
import { useTheme } from "@/theme/theme";

export type DockTab = { key: string; label: string; Icon: React.ComponentType<{ size?: number; color?: string; active?: boolean }> };
export const CUSTOMER_TABS: DockTab[] = [
  { key: "index", label: "بطاقاتي", Icon: WalletIcon },
  { key: "rewards", label: "مكافآتي", Icon: GiftIcon },
  { key: "notifications", label: "الإشعارات", Icon: BellIcon },
  { key: "profile", label: "حسابي", Icon: UserIcon },
];

export const MANAGER_TABS: DockTab[] = [
  { key: "index", label: "الرئيسية", Icon: StoreIcon },
  { key: "customers", label: "الزبائن", Icon: UsersIcon },
  { key: "messages", label: "الرسائل", Icon: BellIcon },
  { key: "more", label: "المزيد", Icon: GridIcon },
];
export const SHOW_CARD = { label: "اعرض بطاقتي", Icon: QrIcon };
export const STAMP_NOW = { label: "اختم لزبون", Icon: StampIcon };
type Center = { label: string; Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }> };

const H = 76;
const R = 24;
const HALF = 50;
const DEPTH = 42;
const PAD = 8;
const BTN = 64;
const PILL = 50;
const FAST = { stiffness: 520, damping: 34, mass: 0.8 };
const SLOW = { stiffness: 260, damping: 28, mass: 0.9 };

function barPath(w: number) {
  const m = w / 2;
  return (
    `M${R} 0H${m - HALF}C${m - HALF + 14} 0 ${m - 36} 8 ${m - 32} 18C${m - 26} 34 ${m - 14} ${DEPTH} ${m} ${DEPTH}` +
    `C${m + 14} ${DEPTH} ${m + 26} 34 ${m + 32} 18C${m + 36} 8 ${m + HALF - 14} 0 ${m + HALF} 0H${w - R}` +
    `A${R} ${R} 0 0 1 ${w} ${R}V${H - R}A${R} ${R} 0 0 1 ${w - R} ${H}H${R}A${R} ${R} 0 0 1 0 ${H - R}V${R}A${R} ${R} 0 0 1 ${R} 0Z`
  );
}

export function Dock({ tabs, idx, onPick, center, onCenter, badge = 0 }: { tabs: DockTab[]; idx: number; onPick: (i: number) => void; center: Center; onCenter: () => void; badge?: number }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const l = useSharedValue(0), r = useSharedValue(0);
  const enter = useSharedValue(120);
  const first = useRef(true);
  const half = tabs.length / 2;
  const slot = (w - PAD * 2) / (tabs.length + 1);
  // الأول على اليمين، والخانة الوسطانية للزر
  const xOf = (i: number) => w - PAD - ((i < half ? i : i + 1) + 0.5) * slot;

  useEffect(() => { enter.value = withSpring(0, { stiffness: 300, damping: 30 }); }, [enter]);
  useEffect(() => {
    if (!w) return;
    const x = xOf(idx), nl = x - PILL / 2, nr = x + PILL / 2;
    if (first.current) {
      l.value = nl;
      r.value = nr;
      first.current = false;
      return;
    }
    const right = nr > r.value;
    l.value = withSpring(nl, right ? SLOW : FAST);
    r.value = withSpring(nr, right ? FAST : SLOW);
    if (Platform.OS !== "web") Haptics.selectionAsync();
  }, [idx, w]); // eslint-disable-line react-hooks/exhaustive-deps

  const pillSt = useAnimatedStyle(() => ({ transform: [{ translateX: l.value }], width: Math.max(PILL * 0.7, r.value - l.value) }));
  const navSt = useAnimatedStyle(() => ({ transform: [{ translateY: enter.value }] }));

  return (
    <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingBottom: 10 + insets.bottom, alignItems: "center" }, navSt]}>
      <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={{ width: "100%", maxWidth: 452, height: H, direction: "ltr" } as ViewStyle}>
        {w > 0 && (
          <>
            <Svg width={w} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "drop-shadow(0px 14px 24px rgba(0,0,0,0.35))" } as object}>
              <Path d={barPath(w)} fill={c.dockBg} stroke={c.dockStroke} strokeWidth={1} />
            </Svg>
            <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 13, height: 32, borderRadius: 16, backgroundColor: c.gold2 }, pillSt]} />
            {tabs.map((t, i) => {
              const on = i === idx;
              const n = t.key === "notifications" ? badge : 0;
              return (
                <Pressable
                  key={t.key} accessibilityRole="tab" accessibilityLabel={n ? `${t.label} (${n})` : t.label} accessibilityState={{ selected: on }} onPress={() => onPick(i)}
                  style={{ position: "absolute", top: 0, bottom: 0, left: xOf(i) - slot / 2, width: slot }}
                >
                  {({ pressed }) => (
                    <View style={{ alignItems: "center", transform: [{ scale: pressed ? 0.88 : 1 }] }}>
                      <View style={{ height: 32, marginTop: 13, justifyContent: "center" }}>
                        <t.Icon key={String(on)} active={on} size={23} color={on ? c.forest950 : "rgba(232,243,245,0.8)"} />
                        {n > 0 && (
                          <View style={{ position: "absolute", top: 0, left: 13, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, backgroundColor: c.coral, alignItems: "center", justifyContent: "center" }}>
                            <T size={10} w={700} lh={1.2} color={c.onCoral}>{n > 9 ? "9+" : n}</T>
                          </View>
                        )}
                      </View>
                      <T size={11} w={on ? 700 : 600} lh={1.4} numberOfLines={1} style={{ marginTop: 4 }} color={on ? c.gold2 : "rgba(232,243,245,0.8)"}>{t.label}</T>
                    </View>
                  )}
                </Pressable>
              );
            })}
            <CenterButton x={w / 2} center={center} onPress={onCenter} />
          </>
        )}
      </View>
    </Animated.View>
  );
}

/** زر النص: ينضغط ويهتز مثل ضربة الختم */
function CenterButton({ x, center, onPress }: { x: number; center: Center; onPress: () => void }) {
  const { c } = useTheme();
  const s = useSharedValue(1), rot = useSharedValue(0);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: `${rot.value}deg` }] }));
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={center.label}
      onPressIn={() => { s.value = withTiming(0.9, { duration: 90 }); }}
      onPressOut={() => { s.value = withSpring(1, { stiffness: 480, damping: 16 }); }}
      onPress={() => {
        rot.value = withSequence(withTiming(-10, { duration: 80 }), withSpring(0, { stiffness: 420, damping: 12 }));
        if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
      }}
      style={{ position: "absolute", top: -30, left: x - 44, width: 88, height: H + 30, alignItems: "center" }}
    >
      <Animated.View style={[{
        width: BTN, height: BTN, borderRadius: BTN / 2, alignItems: "center", justifyContent: "center", backgroundColor: c.coral,
        boxShadow: "0px 10px 20px -8px rgba(120, 48, 28, 0.75), inset 0px 1px 0px rgba(255, 255, 255, 0.4)",
      } as ViewStyle, st]}>
        <center.Icon size={30} color={c.onCoral} strokeWidth={2} />
      </Animated.View>
      <T size={11} w={700} lh={1.4} align="center" numberOfLines={1} color="#fff" style={{ position: "absolute", top: 79, left: 0, right: 0 }}>{center.label}</T>
    </Pressable>
  );
}
