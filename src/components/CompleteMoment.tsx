/**
 * لحظة اكتمال البطاقة: آخر ختم ينزل، البطاقة تصعد، الهدية تطلع وتنفتح، والجائزة تصعد منها بكوبون.
 * خط زمني واحد مثل الافتتاحية، وبنفس رسمة الهدية.
 */
import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import { Modal, Platform, useWindowDimensions, View, type ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import type { CardLook } from "@/lib/card-design";
import { BOW, BOX_BODY } from "./Art";
import { E, seg, track, type Seg } from "./aumi/timeline";
import { LoyaltyCard } from "./LoyaltyCard";
import { PrizeIcon } from "./PrizeIcon";
import { Overlay } from "./Overlay";
import { T } from "./T";
import { NATIVE_LOOK } from "@/lib/platform";
import { enter } from "@/theme/motion";
import { Btn } from "./ui";

export type Won = {
  title: string; icon?: string; newCard: string | null; done: number;
  card: { name: string; color: string; logoText: string | null; stampsRequired: number; look: CardLook };
};

const HIT = 0.5; // ضربة آخر ختم
const RISE = 1.15;
const OPEN = 1.85;
const END = 3.1;

const CARD_Y: Seg[] = [[RISE, 0.6, -168, E.inOut]];
const LID_X: Seg[] = [[OPEN, 0.26, 66, E.outSoft], [OPEN + 0.26, 0.34, 92, E.in]];
const LID_Y: Seg[] = [[OPEN, 0.26, -50, E.outSoft], [OPEN + 0.26, 0.34, 58, E.in]];
const LID_R: Seg[] = [[OPEN, 0.26, 30, E.outSoft], [OPEN + 0.26, 0.34, 68, E.in], [OPEN + 0.6, 0.12, 63, E.outSoft]];

export function CompleteMoment({ won, onClose }: { won: Won | null; onClose: () => void }) {
  if (NATIVE_LOOK) return won ? <Overlay onBack={onClose}><Animated.View style={[{ flex: 1 }, enter.fade()]}><Moment won={won} onClose={onClose} /></Animated.View></Overlay> : null;
  return (
    <Modal transparent visible={!!won} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      {won && <Moment won={won} onClose={onClose} />}
    </Modal>
  );
}

const buzz = (strong: boolean) => {
  if (Platform.OS === "web") return;
  if (strong) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
};

function Moment({ won, onClose }: { won: Won; onClose: () => void }) {
  const { width: w, height: h } = useWindowDimensions();
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? END : 0);
  useEffect(() => { t.set(withTiming(END, { duration: END * 1000, easing: Easing.linear })); }, [t]);
  useAnimatedReaction(() => (t.get() >= OPEN ? 2 : t.get() >= HIT ? 1 : 0), (now, before) => {
    if (before !== null && now > before) scheduleOnRN(buzz, now === 2);
  });

  const f = Math.min(1.1, w / 390, h / 780);
  const z = 1.15 * f;
  const cw = Math.min(330, w - 44);
  const cy = h * 0.42;
  const cardSt = useAnimatedStyle(() => {
    const x = t.get();
    const m = seg(x, RISE, 0.6, E.inOut);
    const hit = (x - HIT) / 0.14;
    return {
      opacity: seg(x, 0, 0.25, E.linear),
      transform: [
        { translateY: track(x, 0, CARD_Y) * f + (hit > 0 && hit < 1 ? 7 * Math.sin(Math.PI * hit) : 0) },
        { scale: (0.92 + 0.08 * seg(x, 0, 0.35, E.out)) * (1 - 0.22 * m) }, { rotate: `${-5 * m}deg` },
      ],
    };
  });
  const giftSt = useAnimatedStyle(() => {
    const p = seg(t.get(), RISE + 0.15, 0.6, E.spring);
    return { opacity: t.get() > RISE + 0.15 ? 1 : 0, transform: [{ translateY: 260 * f * (1 - p) }, { scale: 0.3 + 0.7 * p }] };
  });
  const lidSt = useAnimatedStyle(() => {
    const x = t.get();
    return { transform: [{ translateX: track(x, 0, LID_X) * z }, { translateY: track(x, 0, LID_Y) * z }, { rotate: `${track(x, 0, LID_R)}deg` }] };
  });
  const prizeSt = useAnimatedStyle(() => {
    const x = t.get();
    const p = seg(x, OPEN + 0.05, 0.65, E.spring);
    return { opacity: x > OPEN + 0.02 ? 1 : 0, transform: [{ translateY: (120 - 120 * p) * z }, { scale: 0.5 + 0.5 * p }, { rotate: `${-3 * p}deg` }] };
  });
  const textSt = useAnimatedStyle(() => {
    const p = seg(t.get(), OPEN + 0.55, 0.5, E.out);
    return { opacity: p, transform: [{ translateY: 20 * (1 - p) }] };
  });
  const gy = cy + 128 * f;
  const abs: ViewStyle = { position: "absolute" };
  const pw = Math.min(262 * f, w - 60);
  const ph = 92 * f;
  return (
    <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: "#12303a", backgroundImage: "radial-gradient(70% 42% at 50% 46%, rgba(242,154,124,0.3), transparent 100%), linear-gradient(180deg, #1c4854 0%, #12303a 60%, #0e2830 100%)" } as ViewStyle}>
      <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, direction: "ltr" }}>
        <Animated.View style={[abs, { left: (w - cw) / 2, top: cy - 104, width: cw, direction: "rtl" }, cardSt]}>
          <LoyaltyCard name={won.card.name} color={won.card.color} logoText={won.card.logoText} stamps={won.card.stampsRequired} stampsRequired={won.card.stampsRequired} rewardText={won.title} rewardsCount={0} look={won.card.look} animateLast compact />
        </Animated.View>

        <Animated.View style={[abs, { left: w / 2, top: gy, width: 0, height: 0 }, giftSt]}>
          <Animated.View style={[abs, { left: -pw / 2, top: -ph - 40 * z, width: pw, height: ph }, prizeSt]}>
            <Svg width={pw} height={ph} viewBox="0 0 262 92" preserveAspectRatio="none">
              <Path d="M16 1H60A9 9 0 0 0 78 1H246A15 15 0 0 1 261 16V76A15 15 0 0 1 246 91H78A9 9 0 0 0 60 91H16A15 15 0 0 1 1 76V16A15 15 0 0 1 16 1Z" fill="#fffdf9" />
              <Path d="M16 1H60A9 9 0 0 0 69 10V82A9 9 0 0 0 60 91H16A15 15 0 0 1 1 76V16A15 15 0 0 1 16 1Z" fill="#f29a7c" />
              <Path d="M69 16V77" stroke="#163a44" strokeOpacity={0.35} strokeWidth={1.8} strokeDasharray="3 5" strokeLinecap="round" />
            </Svg>
            <View style={[abs, { left: 0, width: 69 * f, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }]}><PrizeIcon icon={won.icon} size={32 * f} color="#3a160a" /></View>
            <View style={[abs, { left: 78 * f, right: 12 * f, top: 0, bottom: 0, justifyContent: "center" }]}>
              <T size={13 * f} w={600} lh={1.3} color="#56666b" align="center">جائزتك</T>
              <T display size={21 * f} lh={1.35} color="#163a44" align="center" numberOfLines={2} adjustsFontSizeToFit>{won.title}</T>
            </View>
          </Animated.View>
          <View style={[abs, { left: -74 * z, top: 6 * z }]}>
            <Svg width={148 * z} height={86 * z} viewBox="-74 6 148 86">
              <Path d={BOX_BODY} fill="#e6b04a" />
              <Path d="M-72 8H72V22H-72Z" fill="#c9952e" fillOpacity={0.55} />
              <Rect x={-11} y={8} width={22} height={82} fill="#7a2f3b" />
            </Svg>
          </View>
          <Animated.View style={[abs, { left: -84 * z, top: -72 * z, transformOrigin: [84 * z, 68 * z, 0] }, lidSt]}>
            <Svg width={168 * z} height={86 * z} viewBox="-84 -72 168 86">
              <Rect x={-82} y={-20} width={164} height={32} rx={10} fill="#efc26a" />
              <Rect x={-11} y={-20} width={22} height={32} fill="#7a2f3b" />
              <Path d={BOW} fill="none" stroke="#7a2f3b" strokeWidth={11} strokeLinejoin="round" />
            </Svg>
          </Animated.View>
        </Animated.View>
        {BITS.map((b, i) => <Bit key={i} b={b} t={t} x={w / 2} y={gy - 30 * f} f={f} />)}
      </View>

      <Animated.View style={[{ position: "absolute", left: 24, right: 24, bottom: Math.max(34, h * 0.06), gap: 6 }, textSt]}>
        <T display size={32} lh={1.4} color="#fff" align="center" accessibilityRole="header">مبروك!</T>
        <T size={16} color="#dbe9eb" align="center">هديتك تنتظرك بـ«مكافآتي». اطلبها هسه أو بزيارتك الجاية.</T>
        {won.newCard && <T size={14} w={600} color="#efc26a" align="center">وانفتحتلك {won.newCard}{won.done > 0 ? ` · كملت ${won.done} ${won.done === 1 ? "بطاقة" : "بطاقات"} لحد هسه` : ""}</T>}
        <Btn onPress={onClose} style={{ marginTop: 14 }}>تمام</Btn>
      </Animated.View>
    </View>
  );
}

const SPARK = "M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z";
const BITS = Array.from({ length: 18 }, (_, i) => {
  const a = -Math.PI * (0.04 + (0.92 * i) / 17);
  const r = 130 + ((i * 37) % 5) * 22;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, spark: i % 3 === 0, size: 4 + (i % 4), color: ["#e6b04a", "#f29a7c", "#6fb8c4"][i % 3], rot: i * 40 };
});
function Bit({ b, t, x, y, f }: { b: (typeof BITS)[number]; t: SharedValue<number>; x: number; y: number; f: number }) {
  const st = useAnimatedStyle(() => {
    const v = t.get();
    const p = seg(v, OPEN + 0.05, 0.6, E.out);
    const q = seg(v, OPEN + 0.6, 0.65, E.in);
    return { opacity: p > 0 ? 1 - q : 0, transform: [{ translateX: b.x * p * f }, { translateY: (b.y * p + 46 * q) * f }, { scale: 0.3 + 0.7 * p }, { rotate: `${b.rot * p}deg` }] };
  });
  return (
    <Animated.View style={[{ position: "absolute", left: x - 11, top: y - 11 }, st]}>
      <Svg width={22} height={22} viewBox="-11 -11 22 22">{b.spark ? <Path d={SPARK} fill={b.color} /> : <Circle r={b.size} fill={b.color} />}</Svg>
    </Animated.View>
  );
}
