import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { type LayoutChangeEvent, Platform, Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Ellipse, Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { InkTrail, INTRO_END, LAUNCH, OPEN, PLATE_R, PRESS, Reveal, T0 } from "@/components/aumi/Intro";
import { AnimatedMark, AumiLockup, BOX } from "@/components/aumi/Mark";
import { BTN, SCENE } from "@/components/aumi/paths";
import { Burst, Floaters, GIFT_AT, GiftBox, ShopCards, Stamper, STOPS, SWAP, wave } from "@/components/aumi/Story";
import { useAumiSounds } from "@/components/aumi/sound";
import { E, seg, track, type Seg } from "@/components/aumi/timeline";
import { T } from "@/components/T";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Press } from "@/components/ui";
import { onboarding } from "@/lib/launch";
import { STORES } from "@/lib/platform";
import { useTheme } from "@/theme/theme";
import type { Mode } from "@/theme/tokens";

const LIGHT = {
  sky: ["#cfe6e8", "#eef3f0"], sun: { x: 195, y: 214, r: 136, color: "#fde8e0" }, far: "#bcdadd", far2: "#a5ccd1", ground: "#e2ddd2", dot: "#163a44",
  story: { ribbon: "#163a44", tool: "#163a44", toolNeck: "#3f8592" },
};
const DARK: typeof LIGHT = {
  sky: ["#17343c", "#1d414b"], sun: { x: 195, y: 226, r: 172, color: "#f6e9e0" }, far: "#1b3b44", far2: "#22464f", ground: "#0f2229", dot: "#ffffff",
  story: { ribbon: "#3f8592", tool: "#3f8592", toolNeck: "#6fb8c4" },
};

const PAGES = [
  { title: "زياراتك صارت هدايا", text: "مطعم، مقهى، عيادة، صالون… كل بطاقاتك بمكان واحد على موبايلك.", cta: "يلا نبدي" },
  { title: "كل زيارة ختم", text: "امسح رمز المكان، والموظف يختملك من موبايله.", cta: "التالي" },
  { title: "كمّل أختامك واستلم هديتك", text: "خصم أو خدمة مجانية أو هدية. سجّل برقمك وابدأ.", cta: "سجّل برقم هاتفك" },
];

const S0 = 0.36; // مقياس المحفظة بالمشهد
const REST = { x: -33, y: -36 };
const S1 = 0.21; // مقياسها بالافتتاحية

/** الافتتاحية (أول مرة بس) ثم ثلاث صفحات بمشهد واحد متواصل.
 *  ماكو أي كلام عن إنشاء حساب متجر: التطبيق ما يبيع اشتراكات (شرط App Store). */
export default function Welcome() {
  const { mode, c } = useTheme();
  const p = mode === "dark" ? DARK : LIGHT;
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { intro: wantIntro } = useLocalSearchParams<{ intro?: string }>();
  const withIntro = wantIntro === "1" && !reduced;

  const [size, setSize] = useState({ w: 0, h: 0 });
  const [sheetH, setSheetH] = useState(0);
  const [heights, setHeights] = useState([0, 0, 0]);
  const textH = heights.every(Boolean) ? Math.max(...heights) : 0;
  const [page, setPage] = useState(withIntro ? 0 : -1); // -1: بعدنا نقرا إذا شافها قبل
  const [opening, setOpening] = useState(withIntro);

  const t = useSharedValue(withIntro ? 0 : INTRO_END);
  const story = useSharedValue(0);
  const amb = useSharedValue(0);
  const forward = useSharedValue(false);
  const audible = useSharedValue(false);
  const sound = useAumiSounds();

  useEffect(() => {
    if (withIntro) return;
    onboarding.seen().then((seen) => {
      const n = seen ? 2 : 0;
      story.set(STOPS[n]);
      setPage(n);
    });
  }, [withIntro, story]);

  const ready = size.w > 0 && sheetH > 0 && textH > 0 && page >= 0;
  useEffect(() => {
    if (!ready || !withIntro) return;
    // الصوت والحركة يبدون سوا
    return sound.whenReady("intro", () => {
      sound.play("intro");
      t.set(withTiming(INTRO_END, { duration: INTRO_END * 1000, easing: Easing.linear }, (ok) => { if (ok) scheduleOnRN(setOpening, false); }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, withIntro, t]);
  useEffect(() => {
    if (!reduced) amb.set(withRepeat(withTiming(1, { duration: 4800, easing: Easing.linear }), -1, false));
  }, [reduced, amb]);

  // هزة وحدة: لحظة ما ينزل الختم الخامس
  useAnimatedReaction(() => story.get() > GIFT_AT + 0.08, (now, before) => {
    if (now && before === false && forward.get()) scheduleOnRN(buzz);
  });

  // صوت الهدية يبدي أول ما يعبر المشهد محطة الصفحة الثانية، حتى لو الزبون مستعجل
  useAnimatedReaction(() => story.get() > STOPS[1] + 0.001, (now, before) => {
    if (now && before === false && audible.get()) scheduleOnRN(sound.play, "gift");
  });

  const go = (n: number) => {
    if (n < 0 || n > 2 || n === page) return;
    const fwd = n > page;
    forward.set(fwd);
    setPage(n);
    if (n === 2) onboarding.done();
    if (reduced) return story.set(STOPS[n]);
    const cur = story.get();
    // خطوة لقدام بسرعتها الطبيعية وبصوتها. الرجوع والتخطي أسرع وبدون صوت
    const step = fwd && n === page + 1;
    audible.set(step);
    if (!step) sound.stop();
    else if (cur < 0.05) sound.play("stamps");
    story.set(withTiming(STOPS[n], { duration: (Math.abs(STOPS[n] - cur) * 1000) / (step ? 1 : 2.6), easing: Easing.linear }));
  };
  const swipe = Gesture.Pan().enabled(!opening).activeOffsetX([-20, 20]).onEnd((e) => {
    // عربي: الصفحة الجاية على اليسار، فالسحب لليمين يجيبها
    if (e.translationX > 60 || e.velocityX > 700) scheduleOnRN(go, page + 1);
    else if (e.translationX < -60 || e.velocityX < -700) scheduleOnRN(go, page - 1);
  });

  // قياسات المشهد
  const { w, h } = size;
  const small = h > 0 && h < 700;
  const top = insets.top + (small ? 54 : 64);
  const areaH = Math.max(120, h - sheetH - top);
  const f = Math.min(w / 390, areaH / 400) || 0.001;
  const stageX = (w - 390 * f) / 2;
  const stageY = top + (areaH - 400 * f) / 2;
  const g = Math.max(w / 390, h / 844) || 0.001;
  const k = S0 * f;

  return (
    <View style={{ flex: 1, overflow: "hidden", backgroundColor: p.sky[0] }} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      {opening && (
        <View style={[StyleSheet.absoluteFill, LAUNCH[mode].bg]}>
          {ready && <InkTrail t={t} w={w} h={h} g={g} slot={LAUNCH[mode].slot} />}
          {ready && <Reveal t={t} x={w / 2 + REVEAL.x * g} y={h / 2 + REVEAL.y * g} w={w} h={h} sky={p.sky[0]} />}
        </View>
      )}

      {ready && <SkyFade t={t} h={h - sheetH + 36} k={p} />}
      {ready && mode === "dark" && <Shops t={t} w={w} h={h - sheetH + 36} k={p} />}
      {ready && <Sun t={t} plate={opening && !!LAUNCH[mode].plate} color={p.sun.color} w={w} h={h} g={g} x={stageX + p.sun.x * f} y={stageY + p.sun.y * f} r={p.sun.r * f} />}
      {ready && mode === "light" && <Shops t={t} w={w} h={h - sheetH + 36} k={p} />}

      <GestureDetector gesture={swipe}>
        <View style={{ flex: 1 }}>
          {ready && (
            <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, direction: "ltr" }}>
              <View style={{ position: "absolute", left: stageX, top: stageY, width: 390 * f, height: 400 * f }}>
                <Shadow t={t} story={story} f={f} />
                <Floaters intro={t} at={OPEN + 1.12} amb={amb} f={f} />
                <ShopCards t={story} f={f} />
              </View>
              <Wallet t={t} story={story} amb={amb} k={k} f={f} g={g} x={stageX + (REST.x + S0 * BOX.x) * f} y={stageY + (REST.y + S0 * BOX.y) * f} w={w} h={h} mode={mode} />
              <View style={{ position: "absolute", left: stageX, top: stageY, width: 390 * f, height: 400 * f }}>
                <Stamper t={story} f={f} k={p.story} />
                <GiftBox t={story} amb={amb} f={f} k={p.story} />
                <Burst t={story} f={f} />
              </View>
            </View>
          )}

          {/* الرأس */}
          <Rise t={t} at={OPEN + 1.05} style={{ position: "absolute", top: insets.top + (small ? 6 : 14), left: 20, right: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between", zIndex: 3 }}>
            <AumiLockup size={small ? 34 : 38} onDark={mode === "dark"} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              {page < 2 && (
                <Pressable accessibilityRole="button" onPress={() => go(2)} hitSlop={8} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 10 }}>
                  <T size={15} w={600} color={mode === "dark" ? "#a6b5b8" : "#2d5c67"}>تخطي</T>
                </Pressable>
              )}
              <ThemeToggle dark={mode === "dark"} />
            </View>
          </Rise>

          {/* الورقة السفلية */}
          <Sheet t={t} h={sheetH} onLayout={(e) => setSheetH(e.nativeEvent.layout.height)} style={{ backgroundColor: c.paper, paddingTop: small ? 18 : 26, paddingBottom: (small ? 8 : 16) + insets.bottom }}>
            <View style={{ height: textH || undefined }}>
              {PAGES.map((x, i) => (
                <PageText key={i} i={i} t={t} story={story} current={i === page} onHeight={(v) => setHeights((o) => (Math.abs(o[i] - v) < 0.5 ? o : o.map((x, j) => (j === i ? v : x))))}>
                  <T display size={small ? 24 : 26.5} lh={1.5} align="center" accessibilityRole="header">{x.title}</T>
                  <T tone="ink2" size={small ? 15 : 16} align="center" style={{ marginTop: 4, maxWidth: 320 }}>{x.text}</T>
                </PageText>
              ))}
            </View>
            <Rise t={t} at={OPEN + 1.12} style={{ flexDirection: "row", justifyContent: "center", marginTop: small ? 2 : 8, marginBottom: small ? 0 : 6 }}>
              {PAGES.map((x, i) => (
                <Pressable key={i} accessibilityRole="button" accessibilityLabel={x.title} accessibilityState={{ selected: i === page }} onPress={() => go(i)} hitSlop={{ top: 8, bottom: 8 }} style={{ paddingVertical: 12, paddingHorizontal: 5 }}>
                  <Dot on={i === page} color={p.dot} />
                </Pressable>
              ))}
            </Rise>
            <Rise t={t} at={OPEN + 1.19}>
              <Press accessibilityRole="button" accessibilityLabel={PAGES[Math.max(0, page)].cta} onPress={() => { if (page < 2) return go(page + 1); sound.stop(); router.push("/login" as never); }} scale={0.97} haptic style={{
                minHeight: small ? 52 : 58, borderRadius: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
                backgroundImage: "linear-gradient(180deg, #f3a98f, #f29a7c)", boxShadow: "inset 0px 1px 0px rgba(255,255,255,0.35), 0px 12px 24px -14px rgba(236,133,101,0.9)",
              } as ViewStyle}>
                <View style={{ alignItems: "center", justifyContent: "center" }}>
                  {PAGES.map((x, i) => <CtaLabel key={i} i={i} story={story} sizer={i === 2}>{x.cta}</CtaLabel>)}
                </View>
                <View style={{ width: 30, height: 30, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(58,22,10,0.12)" }}>
                  <T size={16} w={700} color="#3a160a" lh={1.2}>←</T>
                </View>
              </Press>
            </Rise>
            {/* تطبيق الموبايل للزبون بس، والمتجر يدخل من الويب */}
            {STORES && <Rise t={t} at={OPEN + 1.26}>
              <Pressable accessibilityRole="button" onPress={() => { sound.stop(); router.push("/staff-login" as never); }} style={{ minHeight: 44, marginTop: 6, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 }}>
                <T size={14} tone="ink2">عندك حساب متجر؟</T>
                <T size={14} w={600} style={{ textDecorationLine: "underline" }}>سجّل دخولك</T>
              </Pressable>
            </Rise>}
          </Sheet>
        </View>
      </GestureDetector>
    </View>
  );
}

const buzz = () => { if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); };

/** مكان الشعار وقت الافتتاحية (لوحة 390×844 ومركزها نص الشاشة) */
const L1 = { x: -132.7, y: -172 };
const REVEAL = { x: L1.x + BTN.x * S1, y: L1.y + BTN.y * S1 };

/** المحفظة: تنبني بنص الشاشة، وبعدين نفسها تكبر وتصير محفظة المشهد */
function Wallet({ t, story, amb, k, f, g, x, y, w, h, mode }: {
  t: SharedValue<number>; story: SharedValue<number>; amb: SharedValue<number>; k: number; f: number; g: number;
  x: number; y: number; w: number; h: number; mode: Mode;
}) {
  const word = useSharedValue(1);
  useAnimatedReaction(() => t.get(), (v) => { word.set(1 - seg(v, OPEN + 0.36, 0.2, E.linear)); });
  const st = useAnimatedStyle(() => {
    const v = t.get();
    const a = seg(v, T0 + 0.12, 0.7, E.inOut);
    const b = seg(v, OPEN + 0.5, 0.85, E.morph);
    const s = (S1 * g) / k;
    const px = w / 2 + (-BTN.x * S1 + (L1.x + BTN.x * S1) * a + BOX.x * S1) * g;
    const py = h / 2 + (-BTN.y * S1 + (L1.y + BTN.y * S1) * a + BOX.y * S1) * g;
    const q = 1 - b;
    const drop = 1150 * k * seg(story.get(), SWAP[0] + 0.34, 0.6, E.in);
    const float = -16 * k * wave(amb.get(), 0) * b;
    return { transform: [{ translateX: (px - x) * q }, { translateY: (py - y) * q + drop + float }, { scale: 1 + (s - 1) * q }] };
  });
  return (
    <Animated.View style={[{ position: "absolute", left: x, top: y, transformOrigin: [0, 0, 0] }, st]}>
      <AnimatedMark k={k} t={t} t0={T0} press={PRESS} wordColor={LAUNCH[mode].word} wordDy={LAUNCH[mode].wordDy} word={word} />
    </Animated.View>
  );
}

/** خلفية السماء تبين بعد ما تغطي دوائر الانفتاح الشاشة */
function SkyFade({ t, h, k }: { t: SharedValue<number>; h: number; k: typeof LIGHT }) {
  const st = useAnimatedStyle(() => ({ opacity: seg(t.get(), OPEN + 0.84, 0.4, E.linear) }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, height: h, backgroundImage: `linear-gradient(180deg, ${k.sky[0]}, ${k.sky[1]})` } as ViewStyle, st]} />;
}

function Shops({ t, w, h, k }: { t: SharedValue<number>; w: number; h: number; k: typeof LIGHT }) {
  const st = useAnimatedStyle(() => {
    const p = seg(t.get(), OPEN + 0.78, 0.8, E.out);
    return { opacity: p, transform: [{ translateY: 70 * (1 - p) }] };
  });
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: h, overflow: "hidden" }}>
      <Animated.View style={[StyleSheet.absoluteFill, st]}>
        <Svg width={w} height={h} viewBox="0 0 390 420" preserveAspectRatio="xMidYMax slice">
          <Path d={SCENE.far} fill={k.far} />
          <Path d={SCENE.awnings} fill={k.far2} />
          <Path d={SCENE.doors} fill={k.far2} fillOpacity={0.7} />
          <Path d={SCENE.ground} fill={k.ground} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** القرص ورا المحفظة. بالليل يبدي كدائرة الشعار بالافتتاحية، وبعدين نفسه يكبر ويصير خلفية المشهد */
function Sun({ t, plate, color, w, h, g, x, y, r }: { t: SharedValue<number>; plate: boolean; color: string; w: number; h: number; g: number; x: number; y: number; r: number }) {
  const st = useAnimatedStyle(() => {
    const v = t.get();
    const on = plate ? seg(v, T0 + 0.02, 0.45, E.out) : seg(v, OPEN + 0.34, 0.4, E.out);
    const m = seg(v, T0 + 0.12, 0.7, E.inOut); // يمشي ويا الشعار من مكان الطبّاگة
    const b = seg(v, OPEN + 0.5, 0.85, E.morph);
    const cx = w / 2 - (BTN.x - 632) * S1 * g * (1 - m);
    const cy = h / 2 + ((L1.y + 622 * S1) * m - (BTN.y - 622) * S1 * (1 - m)) * g;
    const s0 = (PLATE_R * g) / r;
    return { opacity: on > 0 ? 1 : 0, transform: [{ translateX: (cx - x) * (1 - b) }, { translateY: (cy - y) * (1 - b) }, { scale: Math.max(0.04, on) * (s0 + (1 - s0) * b) }] };
  });
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, direction: "ltr" }}>
      <Animated.View style={[{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: r, backgroundColor: color }, st]} />
    </View>
  );
}

const SH_S: Seg[] = [[SWAP[0] + 0.4, 0.5, 0.5, E.inOut], [SWAP[1] + 0.6, 0.5, 0.8, E.inOut]];
const SH_O: Seg[] = [[SWAP[0] + 0.4, 0.5, 0.06, E.inOut], [SWAP[1] + 0.6, 0.5, 0.16, E.inOut]];
function Shadow({ t, story, f }: { t: SharedValue<number>; story: SharedValue<number>; f: number }) {
  const st = useAnimatedStyle(() => ({ opacity: track(story.get(), 0.16, SH_O) * seg(t.get(), OPEN + 1, 0.4, E.linear), transform: [{ scaleX: track(story.get(), 1, SH_S) }] }));
  return (
    <Animated.View style={[{ position: "absolute", left: 75 * f, top: 373 * f }, st]}>
      <Svg width={240 * f} height={22 * f} viewBox="-120 -11 240 22"><Ellipse cx={0} cy={0} rx={120} ry={11} fill="#0c2328" /></Svg>
    </Animated.View>
  );
}

function Sheet({ t, h, style, onLayout, children }: { t: SharedValue<number>; h: number; style: ViewStyle; onLayout: (e: LayoutChangeEvent) => void; children: React.ReactNode }) {
  const st = useAnimatedStyle(() => ({ opacity: h ? 1 : 0, transform: [{ translateY: (h * 1.08 + 20) * (1 - seg(t.get(), OPEN + 0.6, 0.7, E.out)) }] }));
  return (
    <Animated.View onLayout={onLayout} style={[{ position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 2, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, boxShadow: "0px -14px 40px -26px rgba(12,35,40,0.4)" }, style, st]}>
      {children}
    </Animated.View>
  );
}

/** دخول هادئ من تحت وقت الافتتاحية */
function Rise({ t, at, style, children }: { t: SharedValue<number>; at: number; style?: ViewStyle; children: React.ReactNode }) {
  const st = useAnimatedStyle(() => { const p = seg(t.get(), at, 0.5, E.out); return { opacity: p, transform: [{ translateY: 18 * (1 - p) }] }; });
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

function PageText({ i, t, story, current, onHeight, children }: { i: number; t: SharedValue<number>; story: SharedValue<number>; current: boolean; onHeight: (h: number) => void; children: React.ReactNode }) {
  const st = useAnimatedStyle(() => {
    const x = story.get();
    const inn = i === 0 ? 1 : seg(x, SWAP[i - 1] + 0.22, 0.42, E.out);
    const out = i === 2 ? 0 : seg(x, SWAP[i], 0.22, E.in);
    const first = i === 0 ? seg(t.get(), OPEN + 0.96, 0.5, E.out) : 1;
    return { opacity: inn * (1 - out) * first, transform: [{ translateX: -34 * (1 - inn) + 26 * out }, { translateY: 18 * (1 - first) }] };
  });
  return (
    <Animated.View onLayout={(e) => onHeight(e.nativeEvent.layout.height)} accessibilityElementsHidden={!current} importantForAccessibility={current ? "auto" : "no-hide-descendants"} aria-hidden={!current}
      style={[{ position: "absolute", top: 0, left: 0, right: 0, alignItems: "center" }, st]}>
      {children}
    </Animated.View>
  );
}

function CtaLabel({ i, story, sizer, children }: { i: number; story: SharedValue<number>; sizer: boolean; children: string }) {
  const st = useAnimatedStyle(() => {
    const x = story.get();
    const inn = i === 0 ? 1 : seg(x, SWAP[i - 1] + 0.16, 0.26, E.out);
    const out = i === 2 ? 0 : seg(x, SWAP[i], 0.18, E.outSoft);
    return { opacity: inn * (1 - out), transform: [{ translateY: 12 * (1 - inn) - 12 * out }] };
  });
  return (
    <Animated.View aria-hidden style={[sizer ? null : { position: "absolute" }, st]}>
      <T size={18} w={700} color="#3a160a" numberOfLines={1}>{children}</T>
    </Animated.View>
  );
}

function Dot({ on, color }: { on: boolean; color: string }) {
  const st = useAnimatedStyle(() => ({ width: withTiming(on ? 24 : 7, { duration: 280, easing: Easing.bezier(0.23, 1, 0.32, 1) }), opacity: withTiming(on ? 1 : 0.25, { duration: 200 }) }), [on]);
  return <Animated.View style={[{ height: 7, borderRadius: 9, backgroundColor: color }, st]} />;
}
