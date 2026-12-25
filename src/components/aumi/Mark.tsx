import { memo } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, G, Path } from "react-native-svg";
import { BTN, CARDS, CARDS_LONG, GIFT, STRAP, WALLET, WORD, WORD_W } from "./paths";
import { E, seg } from "./timeline";

/** ألوان الشعار ثابتة بكل مكان، نفس أيقونة التطبيق: المحفظة بترولية دائماً */
export const MARK = { wallet: "#163a44", c1: "#3f8592", c2: "#f29a7c", c3: "#e6b04a", gift: "#163a44", btn: "#f29a7c" };
/** أرضية الأيقونة */
export const TILE = "#f4f2ee";

function GiftShape({ color }: { color: string }) {
  return (
    <G transform={`translate(${GIFT.x} ${GIFT.y}) rotate(${GIFT.rotate})`}>
      <Path d={GIFT.lid} fill={color} />
      <Path d={GIFT.box} fill={color} />
      <Path d={GIFT.bow} fill="none" stroke={color} strokeWidth={13} strokeLinejoin="round" />
    </G>
  );
}

/** الشعار الثابت */
export const AumiMark = memo(function AumiMark({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="270 258 722 722">
      <Path d={WALLET} fill={MARK.wallet} />
      <Path d={STRAP} fill={MARK.wallet} />
      <Path d={CARDS[0]} fill={MARK.c1} />
      <Path d={CARDS[1]} fill={MARK.c2} />
      <Path d={CARDS[2]} fill={MARK.c3} />
      <GiftShape color={MARK.gift} />
      <Circle cx={BTN.x} cy={BTN.y} r={BTN.r} fill={MARK.btn} />
    </Svg>
  );
});

/** الشعار ويا الاسم بسطر واحد، لرأس الشاشات. على الغامق ينحط الشعار داخل مربع الأيقونة حتى يبقى بلونه */
export const AumiLockup = memo(function AumiLockup({ size = 38, onDark }: { size?: number; onDark?: boolean }) {
  const h = size * 0.53;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="AUMI Card" style={{ direction: "ltr", flexDirection: "row", alignItems: "center", gap: size * (onDark ? 0.26 : 0.2) }}>
      <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center", borderRadius: size * 0.27, backgroundColor: onDark ? TILE : "transparent" }}>
        <AumiMark size={onDark ? size * 0.74 : size} />
      </View>
      <Svg width={(h * WORD_W) / 146} height={h} viewBox={`0 -142 ${WORD_W} 146`}>
        {WORD.map((d) => <Path key={d} d={d} fill={onDark ? "#ffffff" : MARK.wallet} />)}
      </Svg>
    </View>
  );
});

/* ---------------- الشعار المتحرك ---------------- */

/** لوحة الشعار المتحرك: المحفظة فوق والاسم تحتها (بوحدات رسم الشعار) */
export const BOX = { x: 100, y: 240, w: 1064, h: 1000 };
const SLOT_Y = 584; // فتحة المحفظة: البطاقات ما تبين تحتها
const FROM = [[-222, 340], [-230, 330], [-240, 330]] as const;
const fill: ViewStyle = { position: "absolute", left: 0, top: 0, right: 0, bottom: 0 };

/** أوقات بناء الشعار، محسوبة من لحظة ما تنضغط الطبّاگة */
export const BUILD = { card: 0.42, gap: 0.1, gift: 0.86, word: 0.8, letter: 0.045, end: 1.65 };

/** k = بكسل لكل وحدة رسم. t = الخط الزمني. t0 = لحظة ما تصير النقطة طبّاگة.
 *  wordDy ينزّل الاسم شوية لما الشعار داخل دائرة (الوضع الليلي). */
export function AnimatedMark({ k, t, t0, press, wordColor, wordDy = 0, word }: {
  k: number; t: SharedValue<number>; t0: number; press: number; wordColor: string; wordDy?: number; word?: SharedValue<number>;
}) {
  const origin = [(BTN.x - BOX.x) * k, (BTN.y - BOX.y) * k, 0];
  const bodySt = useAnimatedStyle(() => {
    const p = seg(t.get(), t0 + 0.04, 0.55, E.out);
    return { opacity: Math.min(1, p * 1.6), transform: [{ scale: 0.12 + 0.88 * p }] };
  });
  const btnSt = useAnimatedStyle(() => {
    const x = t.get();
    const squeeze = 1 - 0.28 * seg(x, press, 0.12, E.in) + 0.28 * seg(x, press + 0.12, 0.1, E.outSoft);
    return { opacity: x >= t0 ? 1 : 0, transform: [{ scale: (1.7 - 0.7 * seg(x, t0, 0.4, E.hit)) * squeeze }] };
  });
  const wordSt = useAnimatedStyle(() => ({ opacity: word ? word.get() : 1 }));
  const r = BTN.r * k;
  return (
    <View pointerEvents="none" style={{ direction: "ltr", width: BOX.w * k, height: BOX.h * k }}>
      {/* البطاقات، مقصوصة عند فتحة المحفظة */}
      <View style={{ position: "absolute", left: 0, top: 0, width: BOX.w * k, height: (SLOT_Y - BOX.y) * k, overflow: "hidden" }}>
        {[0, 1, 2].map((i) => <CardOut key={i} i={i} k={k} t={t} t0={t0} />)}
      </View>
      <Animated.View style={[fill, { transformOrigin: origin }, bodySt]}>
        <Svg width={BOX.w * k} height={BOX.h * k} viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`}>
          <Path d={WALLET} fill={MARK.wallet} />
          <Path d={STRAP} fill={MARK.wallet} />
        </Svg>
      </Animated.View>
      <Animated.View style={[{ position: "absolute", left: origin[0] - r, top: origin[1] - r, width: 2 * r, height: 2 * r, borderRadius: r, backgroundColor: MARK.btn }, btnSt]} />
      {/* الاسم: كل حرف يصعد لحاله من ورا حافة */}
      <Animated.View style={[{ position: "absolute", left: (632 - WORD_W / 2 - BOX.x) * k, top: (1040 + wordDy - BOX.y) * k, width: WORD_W * k, height: 190 * k, overflow: "hidden" }, wordSt]}>
        {WORD.map((d, i) => <Letter key={i} d={d} i={i} k={k} t={t} t0={t0} color={wordColor} />)}
      </Animated.View>
    </View>
  );
}

function CardOut({ i, k, t, t0 }: { i: number; k: number; t: SharedValue<number>; t0: number }) {
  const st = useAnimatedStyle(() => {
    const q = 1 - seg(t.get(), t0 + BUILD.card + i * BUILD.gap, 0.62, E.pop);
    return { transform: [{ translateX: FROM[i][0] * k * q }, { translateY: FROM[i][1] * k * q }] };
  });
  const gift = useAnimatedStyle(() => {
    const p = seg(t.get(), t0 + BUILD.gift, 0.45, E.hit);
    return { opacity: Math.min(1, Math.max(0, p * 1.5)), transform: [{ scale: 0.4 + 0.6 * p }, { rotate: `${-30 * (1 - p)}deg` }] };
  });
  const box = { width: BOX.w * k, height: BOX.h * k, viewBox: `${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}` };
  return (
    <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: BOX.w * k, height: BOX.h * k }, st]}>
      <Svg {...box}><Path d={CARDS_LONG[i]} fill={[MARK.c1, MARK.c2, MARK.c3][i]} /></Svg>
      {i === 2 && (
        <Animated.View style={[fill, { transformOrigin: [(GIFT.x - BOX.x) * k, (GIFT.y - BOX.y) * k, 0] }, gift]}>
          <Svg {...box}><GiftShape color={MARK.gift} /></Svg>
        </Animated.View>
      )}
    </Animated.View>
  );
}

function Letter({ d, i, k, t, t0, color }: { d: string; i: number; k: number; t: SharedValue<number>; t0: number; color: string }) {
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: 190 * k * (1 - seg(t.get(), t0 + BUILD.word + i * BUILD.letter, 0.5, E.out)) }] }));
  return (
    <Animated.View style={[fill, st]}>
      <Svg width={WORD_W * k} height={190 * k} viewBox={`0 -166 ${WORD_W} 190`}><Path d={d} fill={color} /></Svg>
    </Animated.View>
  );
}
