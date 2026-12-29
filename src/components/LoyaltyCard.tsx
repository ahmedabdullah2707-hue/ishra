/**
 * بطاقة الولاء: نسخة من web/src/components/LoyaltyCard.tsx + قواعد .loyalty بـ globals.css.
 * قواعد الأختام تنطبق بنفس ترتيب وأولوية CSS حتى يطلع الشكل نفسه بالضبط (حتى بالوضع الليلي).
 */
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { Pressable, View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, Line, Pattern, Rect } from "react-native-svg";
import type { CardLook } from "@/lib/card-design";
import { colorMix } from "@/lib/color";
import { NATIVE_LOOK } from "@/lib/platform";
import { DashLine, DashRing } from "./DashRing";
import { useTheme } from "@/theme/theme";
import { Logo } from "./Logo";
import { PrizeIcon, defaultPrizeIcon } from "./PrizeIcon";
import { StampGlyph } from "./StampGlyph";
import { T } from "./T";
import { EASE, enter, stampHit } from "@/theme/motion";

type Props = {
  name: string;
  color: string;
  logoText: string | null;
  stamps: number;
  stampsRequired: number;
  rewardText: string;
  rewardsCount: number;
  subtitle?: string;
  animateLast?: boolean;
  /** أختام هالزيارة: تنطبع وحدة ورا الثانية، وآخر gifts منها ذهبية (هدية عرض) */
  fresh?: { from: number; to: number; gifts: number } | null;
  compact?: boolean;
  look?: CardLook;
  onSlot?: (n: number) => void;
  hotSlot?: number | null;
  /** بدون حركات دخول (البطاقة الطائرة) */
  still?: boolean;
  /** لون خلفية الصفحة (لثقوب شكل التذكرة) */
  holeColor?: string;
};

type StampStyle = {
  w: number | "auto"; h: number | "auto"; r: number;
  bw: number; bs: "solid" | "dashed" | "dotted"; bc: string;
  bg: string; color: string; shadow?: string; opacity?: number;
};

/** أماكن الأختام بالشاشة (للسحب: «اسحبني على ختم») */
const SLOTS = new Map<number, { x: number; y: number; w: number; h: number }>();
/** رقم الختم اللي تحت نقطة بالشاشة (إحداثيات النافذة) */
export function slotAt(x: number, y: number): number | null {
  for (const [n, r] of SLOTS) if (x >= r.x - 6 && x <= r.x + r.w + 6 && y >= r.y - 6 && y <= r.y + r.h + 6) return n;
  return null;
}
function SlotHit({ n, onPress, children }: { n: number; onPress: () => void; children: React.ReactNode }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ref = useRef<any>(null);
  const measure = () => ref.current?.measureInWindow?.((x: number, y: number, w: number, h: number) => SLOTS.set(n, { x, y, w, h }));
  useEffect(() => () => { SLOTS.delete(n); }, [n]);
  return <Pressable ref={ref} onLayout={measure} onPressIn={measure} onPress={onPress}>{children}</Pressable>;
}
export const remeasureSlots = () => SLOTS.clear();

export function LoyaltyCard(p: Props) {
  const { c, mode } = useTheme();
  const [width, setWidth] = useState(0);
  const stamps = Math.min(p.stamps, p.stampsRequired);
  const remaining = Math.max(0, p.stampsRequired - stamps);
  const look = p.look;
  const style = look?.style ?? "classic";
  const glyph = look?.stamp ?? "stamp";
  const prizes = new Map((look?.milestones ?? []).map((m) => [m.at, m]));
  if (prizes.size === 0) prizes.set(p.stampsRequired, { at: p.stampsRequired, title: p.rewardText, kind: "free_item" });
  const small = p.stampsRequired > 12;
  const tiny = p.stampsRequired > 20;
  const designed = !!look;
  const hasImg = !!look?.image;
  const light = !!look?.ink && look.ink !== "#fff";
  const ink = look?.ink ?? "#fff";
  const stampInk = look?.stampInk || p.color || c.forest800;
  const gold2 = c.gold2;
  const dark = mode === "dark";
  const editable = !!p.onSlot;
  const subtitle = p.subtitle ?? look?.stageLabel ?? `كل ${p.stampsRequired} أختام = ${p.rewardText}`;

  const radius = style === "minimal" ? 22 : style === "ticket" ? 18 : 26;
  const inset = style === "glass" ? 4 : style === "retro" ? 6 : 0;
  const bg = look ? look.bg : `radial-gradient(120% 90% at 100% 0%, ${colorMix(p.color, 70, "#ffffff", 12)} 0%, transparent 55%), ${p.color}`;
  const shadow = style === "minimal" ? "0px 14px 30px -20px rgba(0,0,0,0.55)" : "0px 18px 40px -22px rgba(0,0,0,0.6)";
  const logoBg = hasImg ? "rgba(0,0,0,0.28)" : light ? "rgba(43,29,14,0.1)" : style === "minimal" ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.16)";
  const tShadow = hasImg ? { textShadowColor: "rgba(0,0,0,0.45)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 } : null;

  /** قواعد .stamp بنفس أولوية CSS (specificity ثم الترتيب) */
  function stampStyle(on: boolean, gift: boolean, giftOn: boolean, hot: boolean, bonus: boolean): StampStyle {
    const s: StampStyle = { w: 34, h: 34, r: 999, bw: 2, bs: "dashed", bc: "rgba(255,255,255,0.5)", bg: "transparent", color: ink };
    const rules: [number, boolean, () => void][] = [
      [20, on, () => Object.assign(s, { bg: "#fff", bw: 2, bs: "solid", bc: "#fff", color: p.color })],
      [20, gift, () => Object.assign(s, { bs: "solid", bc: gold2, color: gold2 })],
      [30, designed && on, () => (s.color = stampInk)],
      [30, light, () => (s.bc = "rgba(43,29,14,0.35)")],
      [40, light && on, () => Object.assign(s, { bg: "#2b1d0e", bc: "#2b1d0e", color: "#f3e6cc" })],
      [20, giftOn, () => Object.assign(s, { bg: gold2, bw: 2, bs: "solid", bc: gold2, color: "#3b2a06" })],
      [20, small, () => Object.assign(s, { w: 28, h: 28 })],
      [20, tiny, () => Object.assign(s, { w: "auto", h: "auto" })],
      [30, style === "minimal", () => Object.assign(s, { bw: 1.5, bs: "solid", bc: "rgba(255,255,255,0.35)" })],
      [40, style === "minimal" && on, () => (s.bg = "rgba(255,255,255,0.95)")],
      [30, style === "ticket", () => Object.assign(s, { bw: 0, bg: "rgba(0,0,0,0.22)", shadow: "inset 0px 2px 5px rgba(0,0,0,0.35)" })],
      [40, style === "ticket" && gift, () => Object.assign(s, { bg: "rgba(0,0,0,0.22)", color: gold2, shadow: `inset 0px 2px 5px rgba(0,0,0,0.35), 0px 0px 0px 2px ${gold2}` })],
      [40, style === "ticket" && on, () => Object.assign(s, { bg: "#fff", shadow: "0px 2px 6px rgba(0,0,0,0.25)" })],
      [50, light && style === "ticket" && !on, () => (s.bg = "rgba(43,29,14,0.12)")],
      [30, style === "glass", () => Object.assign(s, { bw: 1.5, bs: "solid", bc: "rgba(255,255,255,0.45)", bg: "rgba(255,255,255,0.12)" })],
      [40, style === "glass" && on, () => (s.bg = "rgba(255,255,255,0.92)")],
      [30, style === "bold", () => Object.assign(s, { r: 10, w: 28, h: 38, bw: 2, bs: "solid", bc: "rgba(255,255,255,0.4)" })],
      [40, style === "bold" && small, () => Object.assign(s, { w: 22, h: 30 })],
      [40, style === "bold" && on, () => (s.bc = "#fff")],
      [30, style === "retro", () => Object.assign(s, { bw: 2, bs: "dotted", bc: s.color, opacity: 0.9 })],
      [40, style === "retro" && on, () => Object.assign(s, { bg: "transparent", bw: 2.5, bs: "solid", bc: stampInk, color: stampInk })],
      [50, light && style === "retro" && on, () => Object.assign(s, { bg: "transparent", color: stampInk, bc: stampInk })],
      // :root[data-theme="dark"] .stamp.on → أعلى من (0,3,0) وأقل من (0,4,0)
      [35, dark && on && !giftOn, () => Object.assign(s, { bg: "#ece9e2", bc: "#ece9e2" })],
      [30, hot, () => (s.shadow = `0px 0px 0px 3px ${gold2}, 0px 0px 18px ${gold2}`)],
      [99, bonus && on, () => Object.assign(s, { bg: c.gold, bc: "#ffe2a3", color: "#2b1d07", shadow: "0px 0px 0px 2px rgba(255,226,163,0.35), 0px 0px 16px rgba(230,176,74,0.75)" })],
    ];
    rules.map((r, i) => [r[0], i, r] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([, , r]) => r[1] && r[2]());
    return s;
  }

  const gap = tiny ? 5 : style === "bold" || small ? 6 : 8;
  const tinySize = tiny && width ? (width - 36 - inset * 2 - gap * 9) / 10 : 0;
  const glyphSize = tiny ? Math.max(10, tinySize * 0.6) : small ? 15 : 18;

  const content = (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        borderRadius: radius, overflow: "hidden", padding: 18, paddingBottom: 16,
        ...splitBg(hasImg ? "#000" : bg),
        aspectRatio: designed ? 1080 / 680 : undefined,
        boxShadow: "inset 0px 1px 0px rgba(255,255,255,0.18)",
      } as ViewStyle}
    >
      {hasImg && <Image source={{ uri: look!.image! }} style={{ position: "absolute", inset: 0 }} contentFit="cover" />}
      <Decor style={style} hasImg={hasImg} ink={ink} radius={radius} />
      {/* ثقوب التذكرة داخل البطاقة (مقصوصة ويا حوافها): نصها اللي برّه كان يطلع دوائر على الصفحة وفوق البطاقات المرصوصة */}
      {style === "ticket" && <TicketHoles color={p.holeColor ?? c.cream} />}

      {/* الرأس */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: inset }}>
        <View style={{ width: 48, height: 48, borderRadius: style === "minimal" ? 999 : 15, backgroundColor: logoBg, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          {hasImg && <BlurView intensity={20} style={{ position: "absolute", inset: 0 }} />}
          <Logo text={p.logoText} name={p.name} color={ink} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T display={style !== "minimal"} w={style === "minimal" ? 600 : 700} size={19} lh={1.3} color={ink} numberOfLines={1} style={tShadow ?? undefined}>{p.name}</T>
          {/* .sub العامة تعطي لون ink-2 و .loyalty .sub تغير الحجم والشفافية بس (نفس الموقع) */}
          <T size={13} color={ink} style={[{ opacity: 0.85, marginTop: 2 }, tShadow ?? {}]} numberOfLines={1}>{subtitle}</T>
        </View>
        {style === "bold" ? (
          <T display size={38} w={800} lh={1.1} color={ink} align="left">
            {stamps}
            <T display size={16} lh={1.1} color={ink} style={{ opacity: 0.7 }}>/{p.stampsRequired}</T>
          </T>
        ) : (
          p.rewardsCount > 0 && (
            <Animated.View style={[enter.fade(), { backgroundColor: c.gold, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10 }]}>
              <T size={13} w={600} color="#2b1d07" lh={1.4}>{p.rewardsCount > 1 ? `${p.rewardsCount} هدايا` : "هدية جاهزة"}</T>
            </Animated.View>
          )
        )}
      </View>

      {/* الأختام */}
      <View
        style={{
          flexDirection: "row", flexWrap: "wrap", gap, marginTop: designed ? "auto" : 16, paddingTop: designed ? 12 : 0,
          marginHorizontal: inset,
          ...(hasImg ? { padding: 10, borderRadius: 18, backgroundColor: "rgba(0,0,0,0.38)", overflow: "hidden" } : null),
        }}
      >
        {hasImg && <BlurView intensity={18} style={{ position: "absolute", inset: 0 }} />}
        {Array.from({ length: p.stampsRequired }, (_, i) => {
          const n = i + 1;
          const on = i < stamps;
          const prize = prizes.get(n);
          const f = p.fresh;
          const isNew = on && (f ? i >= f.from && i < f.to : !!p.animateLast && i === stamps - 1);
          const order = f ? i - f.from : 0;
          const bonus = !!f && f.gifts > 0 && i >= f.to - f.gifts && i < f.to;
          const st = stampStyle(on, !!prize && !on, !!prize && on, p.hotSlot === n, bonus);
          const w = st.w === "auto" ? tinySize : st.w;
          const h = st.h === "auto" ? tinySize : st.h;
          // المنقط بالموبايل ينرسم مثل المتصفح (DashRing)
          const ring = NATIVE_LOOK && st.bs !== "solid" && st.bw > 0;
          const body = (
            <Animated.View
              key={`${i}-${on}`}
              style={[p.still ? null : isNew ? stampHit(order) : enter.scale(i, 60), {
                width: w, height: h, borderRadius: st.r, borderWidth: ring ? 0 : st.bw, borderStyle: ring ? "solid" : st.bs, borderColor: st.bc,
                backgroundColor: st.bg, boxShadow: st.shadow, opacity: st.opacity ?? 1, alignItems: "center", justifyContent: "center",
              } as ViewStyle]}
            >
              {ring && w > 0 && <DashRing w={w} h={h} r={st.r} bw={st.bw} color={st.bc} style={st.bs as "dashed"} />}
              {on ? (
                <StampGlyph kind={glyph} size={glyphSize} color={st.color} logoText={p.logoText} name={p.name} />
              ) : prize ? (
                <PrizeIcon icon={prize.icon ?? defaultPrizeIcon(prize.kind)} size={17} color={st.color} />
              ) : editable ? (
                <T size={15} w={700} color={st.color} style={{ opacity: 0.45 }} align="center">+</T>
              ) : null}
            </Animated.View>
          );
          return editable ? <SlotHit key={i} n={n} onPress={() => p.onSlot?.(n)}>{body}</SlotHit> : <View key={i}>{body}</View>;
        })}
      </View>

      {!p.compact && (
        <>
          <View style={{ height: style === "minimal" ? 3 : 6, borderRadius: 6, backgroundColor: light ? "rgba(43,29,14,0.15)" : "rgba(255,255,255,0.2)", overflow: "hidden", marginTop: 14, marginHorizontal: inset }}>
            <Progress pct={stamps / p.stampsRequired} color={gold2} still={p.still} />
          </View>
          <View style={{ marginTop: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, marginHorizontal: inset }}>
            <T size={14} color={ink} style={tShadow ? { textShadowColor: "rgba(0,0,0,0.6)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 } : undefined}>{stamps} / {p.stampsRequired}</T>
            <T size={14} color={ink} style={{ opacity: 0.85 }}>{remaining === 0 ? "مكتملة!" : `باقي ${remaining} ${remaining === 1 ? "ختم" : "أختام"}`}</T>
          </View>
        </>
      )}
    </View>
  );

  return (
    <View style={{ borderRadius: radius, boxShadow: shadow } as ViewStyle}>
      {content}
    </View>
  );
}

/** شريط التقدم: يمتد من الصفر أول مرة، وبعدها من مكانه لمكانه الجديد */
function Progress({ pct, color, still }: { pct: number; color: string; still?: boolean }) {
  const w = useSharedValue(still ? pct : 0);
  useEffect(() => { w.value = withDelay(180, withTiming(pct, { duration: 720, easing: EASE.move })); }, [pct, w]);
  const st = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return <Animated.View style={[{ height: "100%", backgroundColor: color, borderRadius: 6 }, st]} />;
}

/** الزخارف (::before و ::after بالموقع) لكل شكل */
function Decor({ style, hasImg, ink, radius }: { style: string; hasImg: boolean; ink: string; radius: number }) {
  if (hasImg) return null;
  const abs = { position: "absolute" as const, inset: 0 };
  // ::before
  let before: React.ReactNode = null;
  if (style === "glass") {
    before = <View pointerEvents="none" style={[abs, { backgroundImage: "radial-gradient(40% 60% at 15% 20%, rgba(255,255,255,0.35), transparent 70%), radial-gradient(35% 50% at 90% 90%, rgba(255,255,255,0.22), transparent 70%)" } as ViewStyle]} />;
  } else if (style === "retro") {
    before = (
      <Svg pointerEvents="none" style={[abs, { opacity: 0.12 }]} width="100%" height="100%">
        <Defs>
          <Pattern id="st" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <Line x1={0} y1={0} x2={0} y2={7} stroke={ink} strokeWidth={1} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#st)" />
      </Svg>
    );
  } else if (style !== "minimal") {
    before = (
      <Svg pointerEvents="none" style={[abs, { opacity: 0.08 }]} width="100%" height="100%">
        <Defs>
          <Pattern id="dots" width={14} height={14} patternUnits="userSpaceOnUse">
            <Circle cx={1} cy={1} r={1} fill="#fff" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#dots)" />
      </Svg>
    );
  }
  // ::after
  let after: React.ReactNode = null;
  if (style === "classic") {
    after = <View pointerEvents="none" style={{ position: "absolute", start: -50, bottom: -70, width: 190, height: 190, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.07)" }} />;
  } else if (style === "ticket") {
    after = NATIVE_LOOK
      ? <Sized style={{ top: "58%", left: 22, right: 22, height: 2 }}>{(w) => <DashLine w={w} bw={2} color="rgba(255,255,255,0.35)" />}</Sized>
      : <View pointerEvents="none" style={{ position: "absolute", top: "58%", left: 22, right: 22, height: 0, borderTopWidth: 2, borderStyle: "dashed", borderColor: "rgba(255,255,255,0.35)" }} />;
  } else if (style === "glass") {
    after = (
      <View pointerEvents="none" style={{ position: "absolute", inset: 10, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(255,255,255,0.28)", overflow: "hidden" }}>
        <BlurView intensity={25} tint="light" style={{ position: "absolute", inset: 0, opacity: 0.4 }} />
      </View>
    );
  } else if (style === "retro") {
    after = NATIVE_LOOK
      ? <Sized style={{ inset: 8, opacity: 0.35 }}>{(w, h) => <DashRing w={w} h={h} r={radius - 7} bw={2} color={ink} />}</Sized>
      : <View pointerEvents="none" style={{ position: "absolute", inset: 8, borderRadius: radius - 7, borderWidth: 2, borderStyle: "dashed", borderColor: ink, opacity: 0.35 }} />;
  }
  return (
    <>
      {before}
      {after}
    </>
  );
}

/** زخرفة تحتاج تعرف قياسها حتى تنرسم */
function Sized({ style, children }: { style: ViewStyle; children: (w: number, h: number) => React.ReactNode }) {
  const [s, setS] = useState<[number, number]>([0, 0]);
  return <View pointerEvents="none" onLayout={(e) => setS([e.nativeEvent.layout.width, e.nativeEvent.layout.height])} style={[{ position: "absolute" }, style]}>{s[0] > 0 && children(s[0], s[1])}</View>;
}

/** ثقوب التذكرة على الجانبين (بدل mask بالموقع) */
function TicketHoles({ color }: { color: string }) {
  return (
    <>
      <View pointerEvents="none" style={{ position: "absolute", top: "58%", left: -12, width: 24, height: 24, marginTop: -12, borderRadius: 999, backgroundColor: color }} />
      <View pointerEvents="none" style={{ position: "absolute", top: "58%", right: -12, width: 24, height: 24, marginTop: -12, borderRadius: 999, backgroundColor: color }} />
    </>
  );
}

/** CSS يسمح بلون أساسي آخر طبقة بالـ background؛ React Native يحتاجه بـ backgroundColor */
export function splitBg(bg: string): ViewStyle {
  const m = bg.match(/^(.*\)),\s*(#[0-9a-f]{3,8}|rgba?\([^)]*\))\s*$/i);
  if (m) return { backgroundImage: m[1], backgroundColor: m[2] } as ViewStyle;
  if (/gradient\(/.test(bg)) return { backgroundImage: bg } as ViewStyle;
  return { backgroundColor: bg };
}
