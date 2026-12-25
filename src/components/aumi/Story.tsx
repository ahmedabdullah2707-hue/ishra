import { memo } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";
import { T } from "@/components/T";
import { toAr } from "@/lib/card-design";
import { Stamp } from "./Intro";
import { SectorIcon, type Sector } from "./Sector";
import { E, seg, track, type Seg } from "./timeline";

/**
 * مشهد التعريف: محفظة ← بطاقات من مجالات مختلفة تنختم ← هدية يطلع منها كوبون. خط زمني واحد، والصفحات محطات عليه.
 * مهم: التطبيق لكل المجالات، فلا تخلي المشهد عن مجال واحد (مو مقاهي بس).
 * الإحداثيات على لوحة 390×400، و f هو مقياسها على الشاشة.
 */
const HX = [96, 48, 0, -48, -96];
const HY = 34;
const K = 1.12; // البطاقة مرسومة بأكبر حجم توصله حتى تبقى حادة

const A = 0.05; // بداية ١ ← ٢
const HIT = [0, 1, 2, 3].map((i) => A + 1.26 + i * 0.36);
const LAST = HIT[3];
export const PAGE1 = LAST + 0.62;
const B = LAST + 0.7; // بداية ٢ ← ٣
HIT.push(B + 0.28);
/** محطات الصفحات على الخط الزمني */
export const STOPS = [0, PAGE1, B + 2.15];
export const GIFT_AT = HIT[4];
export const SWAP = [A, B];

const sx = (i: number) => 195 + HX[i] * K;
const CY = 232; // مركز البطاقة الأمامية
const sy = (i: number) => CY + 38 - HX[i] * 0.055;

const CARD_X: Seg[] = [[A + 0.42, 0.62, 195, E.inOut]];
const CARD_Y: Seg[] = [[A + 0.02, 0.5, 112, E.out], [A + 0.42, 0.62, CY, E.inOut], [B + 0.52, 0.6, 122, E.inOut]];
const CARD_S: Seg[] = [[A + 0.42, 0.62, 1.12, E.inOut], [B + 0.52, 0.6, 0.8, E.inOut]];
const CARD_R: Seg[] = [[A + 0.02, 0.5, 7, E.out], [A + 0.42, 0.62, -3, E.inOut], [B + 0.52, 0.6, -9, E.inOut]];

const ST_X: Seg[] = [[A + 0.8, 0.42, sx(0), E.out]];
const ST_Y: Seg[] = [[A + 0.8, 0.42, 214, E.out]];
const ST_R: Seg[] = [[A + 0.8, 0.42, 0, E.out], [LAST + 0.16, 0.22, -14, E.outSoft], [LAST + 0.38, 0.2, 0, E.in], [B + 0.46, 0.4, -30, E.in]];
[0, 1, 2, 3].forEach((i) => {
  if (i) {
    ST_X.push([HIT[i] - 0.24, 0.22, sx(i), E.inOut]);
    ST_Y.push([HIT[i] - 0.24, 0.12, 206, E.outSoft]);
  }
  ST_Y.push([HIT[i] - 0.02, 0.1, sy(i), E.inFast]);
});
// بين الصفحتين الختم ينزل ويوقف عالأرض جنب البطاقات
ST_X.push([LAST + 0.16, 0.42, 52, E.inOut], [B, 0.24, sx(4), E.inOut], [B + 0.46, 0.4, -70, E.in]);
ST_Y.push([LAST + 0.16, 0.2, 196, E.outSoft], [LAST + 0.36, 0.24, 372, E.in], [B, 0.24, 200, E.outSoft], [HIT[4] - 0.02, 0.1, sy(4), E.inFast], [B + 0.46, 0.4, 120, E.in]);

const GIFT_X: Seg[] = [[B + 0.52, 0.62, 195, E.spring]];
const GIFT_Y: Seg[] = [[B + 0.52, 0.62, 276, E.spring]];
const LID_X: Seg[] = [[B + 1.08, 0.26, 66, E.outSoft], [B + 1.34, 0.34, 102, E.in]];
const LID_Y: Seg[] = [[B + 1.08, 0.26, -46, E.outSoft], [B + 1.34, 0.34, 46, E.in]];
const LID_R: Seg[] = [[B + 1.08, 0.26, 30, E.outSoft], [B + 1.34, 0.34, 68, E.in], [B + 1.68, 0.12, 63, E.outSoft]];

export type StoryColors = { ribbon: string; tool: string; toolNeck: string };

const abs: ViewStyle = { position: "absolute" };

/** الاستهداف الأول: مطعم، عيادة، مقهى. كل محل بلونه، والأمامية هي اللي تنختم */
const SHOPS: { name: string; line: string; icon: Sector; bg: string; hi: string; tone: string }[] = [
  { name: "مطعم البيت", line: "كل 5 زيارات = وجبة مجانية", icon: "food", bg: "#7a2f3b", hi: "#8d3d49", tone: "#f7dcdc" },
  { name: "عيادة لمسة", line: "", icon: "clinic", bg: "#24557f", hi: "#2f6796", tone: "#d5e6f3" },
  { name: "مقهى الشط", line: "", icon: "cafe", bg: "#5a3427", hi: "#6b3d2e", tone: "#f4e4d6" },
];
// مكان البطاقتين الخلفيات بالصفحة الثانية ثم الثالثة: [المركز، الحجم، الميلان]
const BACK = [null, [[183, 1.06, -2], [105, 0.76, -4]], [[136, 1.0, -1], [90, 0.72, 1]]] as const;

export const ShopCards = memo(function ShopCards({ t, f }: { t: SharedValue<number>; f: number }) {
  return <>{[2, 1, 0].map((n) => <ShopCard key={n} n={n} t={t} f={f} />)}</>;
});

function ShopCard({ n, t, f }: { n: number; t: SharedValue<number>; f: number }) {
  const shop = SHOPS[n];
  const front = n === 0;
  const u = K * f;
  const w = 280 * u;
  const h = 176 * u;
  const late = n * 0.05;
  const b = BACK[n];
  const Y: Seg[] = b ? [[A + 0.02 + late, 0.5, 112 - n * 14, E.out], [A + 0.42 + late, 0.62, b[0][0], E.inOut], [B + 0.52, 0.6, b[1][0], E.inOut]] : CARD_Y;
  const S: Seg[] = b ? [[A + 0.42 + late, 0.62, b[0][1], E.inOut], [B + 0.52, 0.6, b[1][1], E.inOut]] : CARD_S;
  const R: Seg[] = b ? [[A + 0.02 + late, 0.5, 7 - n * 6, E.out], [A + 0.42 + late, 0.62, b[0][2], E.inOut], [B + 0.52, 0.6, b[1][2], E.inOut]] : CARD_R;
  const st = useAnimatedStyle(() => {
    const x = t.get();
    return {
      opacity: x > A ? 1 : 0,
      transform: [
        { translateX: (track(x, 214, CARD_X) - 195) * f }, { translateY: (track(x, 250, Y) - 200) * f },
        { scale: track(x, 0.62, S) / K }, { rotate: `${track(x, 0, R)}deg` },
      ],
    };
  });
  // كل ضربة ختم تهز البطاقات شوية
  const thump = useAnimatedStyle(() => {
    const x = t.get();
    let y = 0;
    for (let i = 0; i < 5; i++) {
      const p = (x - HIT[i] - 0.07 - late) / 0.12;
      if (p > 0 && p < 1) y = (5 - n * 1.5) * u * Math.sin(Math.PI * p);
    }
    return { transform: [{ translateY: y }] };
  });
  const r = front ? 20 : 14;
  return (
    <Animated.View style={[abs, { left: 195 * f - w / 2, top: 200 * f - h / 2, width: w, height: h }, st]}>
      <Animated.View style={[{ width: w, height: h }, thump]}>
        <Svg width={w} height={h} viewBox="-140 -88 280 176">
          <Rect x={-140} y={-88} width={280} height={176} rx={24} fill={shop.bg} />
          <Path d="M-140 -64A24 24 0 0 1 -116 -88H40C10 -40 -40 -8 -140 6Z" fill={shop.hi} />
          <Rect x={-139.5} y={-87.5} width={279} height={175} rx={23.5} fill="none" stroke="#fff" strokeOpacity={0.18} />
          {front && <Rect x={-122} y={-66} width={58} height={28} rx={14} fill="#000" fillOpacity={0.2} />}
          {front && HX.map((x, i) => (
            <Circle key={x} cx={x} cy={HY} r={19} fill="#000" fillOpacity={0.13} stroke={i < 4 ? shop.tone : "#e6b04a"} strokeOpacity={i < 4 ? 0.6 : 1} strokeWidth={1.6} strokeDasharray={i < 4 ? "4 4" : undefined} />
          ))}
          {front && <Path d="M-104 31h16v11h-16zM-106 26h20v5h-20zM-96 26v16M-96 26c-3-6-9-4-7 0M-96 26c3-6 9-4 7 0" fill="none" stroke="#e6b04a" strokeWidth={1.7} strokeLinejoin="round" />}
        </Svg>
        <View style={[abs, { right: (front ? 16 : 18) * u, top: (front ? 16 : 7) * u, width: 2 * r * u, height: 2 * r * u, borderRadius: r * u, backgroundColor: shop.tone, alignItems: "center", justifyContent: "center" }]}>
          <SectorIcon name={shop.icon} size={r * 1.25 * u} color={shop.bg} />
        </View>
        <View style={[abs, { left: (front ? 82 : 20) * u, right: (front ? 64 : 54) * u, top: (front ? 17 : 8) * u }]}>
          <T allowFontScaling={false} size={(front ? 17 : 16) * u} w={700} lh={front ? 1.35 : 1.6} color="#fff" numberOfLines={1}>{shop.name}</T>
          {front && <T allowFontScaling={false} size={11.5 * u} lh={1.4} color={shop.tone} numberOfLines={1}>{shop.line}</T>}
        </View>
        {front && (
          <>
            <View style={[abs, { left: 18 * u, top: 22 * u, width: 58 * u, height: 28 * u }]}>
              {[0, 1, 2, 3, 4, 5].map((c) => <Count key={c} n={c} t={t} u={u} />)}
            </View>
            {HX.map((x, i) => <Ink key={i} i={i} t={t} u={u} left={(140 + x) * u} top={(88 + HY) * u} icon={shop.icon} />)}
          </>
        )}
      </Animated.View>
    </Animated.View>
  );
}

function Count({ n, t, u }: { n: number; t: SharedValue<number>; u: number }) {
  const st = useAnimatedStyle(() => {
    const x = t.get();
    const from = n === 0 ? -1 : HIT[n - 1] + 0.1;
    const to = n === 5 ? 1e9 : HIT[n] + 0.1;
    return { opacity: x >= from && x < to ? 1 : 0 };
  });
  return (
    <Animated.View style={[abs, { left: 0, top: 0, right: 0, bottom: 0, justifyContent: "center" }, st]}>
      <T allowFontScaling={false} size={13 * u} w={600} lh={1.3} color="#fff" align="center">{toAr(n)} من 5</T>
    </Animated.View>
  );
}

function Ink({ i, t, u, left, top, icon }: { i: number; t: SharedValue<number>; u: number; left: number; top: number; icon: Sector }) {
  const s = 40 * u;
  const color = i < 4 ? "#f29a7c" : "#e6b04a";
  const ink = useAnimatedStyle(() => {
    const p = seg(t.get(), HIT[i] + 0.08, 0.3, E.hit);
    return { opacity: Math.max(0, Math.min(1, p * 2)), transform: [{ scale: 1.5 - 0.5 * p }, { rotate: `${-22 * (1 - p)}deg` }] };
  });
  const ring = useAnimatedStyle(() => {
    const p = seg(t.get(), HIT[i] + 0.09, 0.5, E.outSoft);
    return { opacity: p > 0 ? 0.9 * (1 - p) : 0, transform: [{ scale: 1 + 1.1 * p }] };
  });
  const at: ViewStyle = { position: "absolute", left: left - s / 2, top: top - s / 2, width: s, height: s };
  return (
    <>
      <Animated.View style={[at, { borderRadius: s, borderWidth: 2.5 * u, borderColor: color }, ring]} />
      <Animated.View style={[at, ink]}><Stamp size={s} color={color} icon={icon} /></Animated.View>
    </>
  );
}

/** ختم الكاشير */
export function Stamper({ t, f, k }: { t: SharedValue<number>; f: number; k: StoryColors }) {
  const st = useAnimatedStyle(() => {
    const x = t.get();
    return {
      opacity: Math.min(seg(x, A + 0.8, 0.2, E.linear), 1 - seg(x, B + 0.66, 0.2, E.linear)),
      transform: [{ translateX: track(x, 430, ST_X) * f }, { translateY: track(x, 150, ST_Y) * f }, { rotate: `${track(x, 24, ST_R)}deg` }],
    };
  });
  return (
    <Animated.View style={[abs, { left: -30 * f, top: -76 * f, transformOrigin: [30 * f, 76 * f, 0] }, st]}>
      <Svg width={60 * f} height={88 * f} viewBox="-30 -76 60 88">
        <Ellipse cx={0} cy={3} rx={21} ry={5} fill="#0c2328" fillOpacity={0.25} />
        <Rect x={-21} y={-14} width={42} height={15} rx={5} fill={k.tool} />
        <Rect x={-21} y={-3} width={42} height={4} rx={2} fill="#f29a7c" />
        <Path d="M-9 -13C-4 -26 -6 -36 -7 -46H7C6 -36 4 -26 9 -13Z" fill={k.toolNeck} />
        <Circle cx={0} cy={-56} r={15} fill={k.tool} />
        <Path d="M-8 -59A8 8 0 0 1 -1 -65" fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** الهدية: تطلع من مكان الختم الخامس، غطاها ينشال، ويصعد كوبون خصم */
export function GiftBox({ t, amb, f, k }: { t: SharedValue<number>; amb: SharedValue<number>; f: number; k: StoryColors }) {
  const z = 1.08 * f; // مرسومة بحجمها النهائي
  const st = useAnimatedStyle(() => {
    const x = t.get();
    const p = seg(x, B + 0.52, 0.62, E.spring);
    return {
      opacity: seg(x, B + 0.5, 0.08, E.linear),
      transform: [
        { translateX: track(x, sx(4), GIFT_X) * f }, { translateY: track(x, 246, GIFT_Y) * f - 5 * f * wave(amb.get(), 0.3) },
        { scale: 0.11 + 0.89 * p }, { rotate: `${-20 * (1 - p)}deg` },
      ],
    };
  });
  const main = useAnimatedStyle(() => {
    const x = t.get();
    const p = seg(x, B + 1.12, 0.62, E.spring);
    return { opacity: x > B + 1.08 ? 1 : 0, transform: [{ translateY: (96 - 96 * p) * z }, { scale: 0.7 + 0.3 * p }, { rotate: `${-5 * p + 1.5 * wave(amb.get(), 0)}deg` }] };
  });
  const second = useAnimatedStyle(() => {
    const x = t.get();
    const p = seg(x, B + 1.2, 0.66, E.spring);
    return { opacity: x > B + 1.16 ? 1 : 0, transform: [{ translateX: -20 * p * z }, { translateY: (84 - 96 * p) * z }, { scale: 0.62 + 0.3 * p }, { rotate: `${-19 * p}deg` }] };
  });
  const lid = useAnimatedStyle(() => {
    const x = t.get();
    return { transform: [{ translateX: track(x, 0, LID_X) * z }, { translateY: track(x, 0, LID_Y) * z }, { rotate: `${track(x, 0, LID_R)}deg` }] };
  });
  return (
    <Animated.View style={[abs, { left: 0, top: 0, width: 0, height: 0 }, st]}>
      <Animated.View style={[abs, { left: -66 * z, top: -84 * z }, second]}><Coupon z={z} paper="#3f8592" stub="#2f6a76" /></Animated.View>
      <Animated.View style={[abs, { left: -66 * z, top: -84 * z }, main]}>
        <Coupon z={z} paper="#fffefc" stub="#f29a7c" />
        <View style={[abs, { left: 42 * z, right: 6 * z, top: 0, bottom: 0, justifyContent: "center" }]}>
          <T allowFontScaling={false} size={13 * z} w={600} lh={1.25} color="#5c6367" align="center">خصم</T>
          <T allowFontScaling={false} size={27 * z} w={700} lh={1.2} color="#163a44" align="center">20%</T>
        </View>
        <View style={[abs, { left: 3 * z, width: 36 * z, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }]}><SectorIcon name="gift" size={21 * z} color="#3a160a" /></View>
      </Animated.View>
      <View style={[abs, { left: -74 * z, top: 6 * z }]}>
        <Svg width={148 * z} height={86 * z} viewBox="-74 6 148 86">
          <Path d="M-72 8H72V74A16 16 0 0 1 56 90H-56A16 16 0 0 1 -72 74Z" fill="#e6b04a" />
          <Path d="M-72 8H72V22H-72Z" fill="#c9952e" fillOpacity={0.55} />
          <Rect x={-11} y={8} width={22} height={82} fill={k.ribbon} />
        </Svg>
      </View>
      <Animated.View style={[abs, { left: -84 * z, top: -72 * z, transformOrigin: [84 * z, 68 * z, 0] }, lid]}>
        <Svg width={168 * z} height={86 * z} viewBox="-84 -72 168 86">
          <Rect x={-82} y={-20} width={164} height={32} rx={10} fill="#efc26a" />
          <Rect x={-11} y={-20} width={22} height={32} fill={k.ribbon} />
          <Path d="M0 -22C-12 -66 -70 -64 -60 -36C-54 -20 -22 -20 0 -22ZM0 -22C12 -66 70 -64 60 -36C54 -20 22 -20 0 -22Z" fill="none" stroke={k.ribbon} strokeWidth={11} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/** ورقة كوبون 132×72 بفتحتين ومكان قطع */
function Coupon({ z, paper, stub }: { z: number; paper: string; stub: string }) {
  return (
    <Svg width={132 * z} height={72 * z} viewBox="0 0 132 72">
      <Path d="M12 1H34A7 7 0 0 0 48 1H120A11 11 0 0 1 131 12V60A11 11 0 0 1 120 71H48A7 7 0 0 0 34 71H12A11 11 0 0 1 1 60V12A11 11 0 0 1 12 1Z" fill={paper} stroke="#163a44" strokeOpacity={0.14} strokeWidth={1.4} />
      <Path d="M12 1H34A7 7 0 0 0 41 8V64A7 7 0 0 0 34 71H12A11 11 0 0 1 1 60V12A11 11 0 0 1 12 1Z" fill={stub} />
      <Path d="M41 13V60" stroke="#163a44" strokeOpacity={0.35} strokeWidth={1.6} strokeDasharray="3 4" strokeLinecap="round" />
    </Svg>
  );
}

const SPARK = "M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z";
const BITS = Array.from({ length: 14 }, (_, i) => {
  const a = -Math.PI * (0.06 + (0.88 * i) / 13);
  const r = 118 + (i % 4) * 22;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, spark: i % 3 === 0, stay: i % 12 === 0, size: 4 + (i % 4), color: ["#f29a7c", "#e6b04a", "#3f8592"][i % 3], rot: i * 40 };
});

/** نثار الهدية */
export const Burst = memo(function Burst({ t, f }: { t: SharedValue<number>; f: number }) {
  return <>{BITS.map((b, i) => <Bit key={i} b={b} t={t} f={f} />)}</>;
});

function Bit({ b, t, f }: { b: (typeof BITS)[number]; t: SharedValue<number>; f: number }) {
  const st = useAnimatedStyle(() => {
    const x = t.get();
    const p = seg(x, B + 1.12, 0.6, E.out);
    const q = seg(x, B + 1.6, 0.5, E.in);
    return {
      opacity: x > B + 1.12 ? 1 - (b.stay ? 0 : q) : 0,
      transform: [{ translateX: (195 + b.x * p) * f }, { translateY: (236 + b.y * p + 26 * q) * f }, { scale: 0.3 + 0.7 * p }, { rotate: `${b.rot * p}deg` }],
    };
  });
  return (
    <Animated.View style={[abs, { left: -11 * f, top: -11 * f }, st]}>
      <Svg width={22 * f} height={22 * f} viewBox="-11 -11 22 22">
        {b.spark ? <Path d={SPARK} fill="#e6b04a" /> : <Circle r={b.size} fill={b.color} />}
      </Svg>
    </Animated.View>
  );
}

/** موجة هادئة بين 0 و 1 من عداد يمشي 0..1 */
export function wave(a: number, phase: number) {
  "worklet";
  return 0.5 - Math.cos((a + phase) * 2 * Math.PI) / 2;
}

/** علامات مجالات تطفو حول المشهد */
const FLOAT: readonly (readonly [number, number, string, Sector])[] = [[20, 72, "#e6b04a", "salon"], [370, 50, "#f29a7c", "cafe"], [372, 236, "#e6b04a", "clinic"], [18, 244, "#f29a7c", "gym"]];
export function Floaters({ intro, at, amb, f }: { intro: SharedValue<number>; at: number; amb: SharedValue<number>; f: number }) {
  return <>{FLOAT.map((_, i) => <Floater key={i} i={i} intro={intro} at={at + i * 0.08} amb={amb} f={f} />)}</>;
}
function Floater({ i, intro, at, amb, f }: { i: number; intro: SharedValue<number>; at: number; amb: SharedValue<number>; f: number }) {
  const [x, y, color, icon] = FLOAT[i];
  const st = useAnimatedStyle(() => {
    const p = seg(intro.get(), at, 0.45, E.hit);
    const v = wave(amb.get(), i * 0.2);
    return { opacity: Math.max(0, Math.min(1, p * 2)), transform: [{ translateY: -9 * f * v }, { scale: 0.5 + 0.5 * p }, { rotate: `${10 * v}deg` }] };
  });
  return (
    <Animated.View style={[abs, { left: (x - 17) * f, top: (y - 17) * f }, st]}><Stamp size={34 * f} color={color} icon={icon} /></Animated.View>
  );
}
