import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { Platform, Pressable, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing, FadeIn, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming, ZoomOut,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BrandMark, GiftIcon, QrIcon, StampIcon, StoreIcon } from "@/components/Icons";
import { GradientText } from "@/components/GradientText";
import { T } from "@/components/T";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Press } from "@/components/ui";
import { toAr } from "@/lib/card-design";
import { useTheme } from "@/theme/theme";

const SEEN = "onb_seen";
const TOTAL = 5;
const seen = {
  get: async () => (Platform.OS === "web" ? globalThis.localStorage?.getItem(SEEN) : await SecureStore.getItemAsync(SEEN)),
  set: () => (Platform.OS === "web" ? globalThis.localStorage?.setItem(SEEN, "1") : SecureStore.setItemAsync(SEEN, "1").catch(() => {})),
};

/** ثلاث شاشات: ترحيب بسيط، شلون يشتغل التطبيق، وتسجيل الزبون (ودخول المتجر بجملة صغيرة تحته) */
export default function Welcome() {
  const { mode } = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  useEffect(() => { seen.get().then((v) => v && setStep(2)); }, []);

  const go = (n: number) => {
    if (n < 0 || n > 2) return;
    setDir(n > step ? 1 : -1);
    setStep(n);
    if (n === 2) seen.set();
  };

  // عربي: السحب لليسار = التالي
  const swipe = Gesture.Pan().activeOffsetX([-20, 20]).onEnd((e) => {
    if (e.translationX < -60) runOnJS(go)(step + 1);
    else if (e.translationX > 60) runOnJS(go)(step - 1);
  });

  return (
    <View style={{
      flex: 1, paddingTop: 14 + insets.top, paddingHorizontal: 22, paddingBottom: 22 + insets.bottom, overflow: "hidden",
      backgroundImage: mode === "dark" ? "linear-gradient(170deg, #17343c 0%, #10262d 50%, #0a1a1f 100%)" : "linear-gradient(170deg, #1f4a55 0%, #143640 50%, #0d262d 100%)",
    } as ViewStyle}>
      {/* التوهجات */}
      <View pointerEvents="none" style={{ position: "absolute", width: 300, height: 300, top: -60, end: -90, borderRadius: 999, backgroundColor: "rgba(242,154,124,0.22)", filter: "blur(70px)" } as ViewStyle} />
      <View pointerEvents="none" style={{ position: "absolute", width: 280, height: 280, bottom: "10%", start: -120, borderRadius: 999, backgroundColor: "rgba(111,184,196,0.16)", filter: "blur(70px)" } as ViewStyle} />

      {/* الرأس */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
          <View style={{ width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" }}>
            <BrandMark size={18} color="#efc26a" />
          </View>
          <T size={18} w={800} color="#fff">ختّومة</T>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {step < 2 && (
            <Pressable onPress={() => go(2)} style={{ paddingVertical: 8, paddingHorizontal: 10 }}>
              <T size={14} w={600} color="rgba(255,255,255,0.6)">تخطي</T>
            </Pressable>
          )}
          <ThemeToggle dark />
        </View>
      </View>

      {/* الشاشة */}
      <GestureDetector gesture={swipe}>
        <View style={{ flex: 1, justifyContent: "center" }}>
          <Animated.View key={step} entering={slideIn(dir)}>
            {step === 0 && <Hello />}
            {step === 1 && <How />}
            {step === 2 && <Join />}
          </Animated.View>
        </View>
      </GestureDetector>

      {step === 2 && <JoinActions />}
      {step < 2 && (
        <View style={{ gap: 18 }}>
          <View style={{ flexDirection: "row", justifyContent: "center", gap: 6 }}>
            {[0, 1, 2].map((i) => <Dot key={i} on={i === step} />)}
          </View>
          <Press onPress={() => go(step + 1)} scale={0.97} haptic style={{
            minHeight: 58, borderRadius: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
            backgroundImage: "linear-gradient(180deg, #f3a98f, #f29a7c)", boxShadow: "inset 0px 1px 0px rgba(255,255,255,0.35), 0px 12px 24px -14px rgba(236,133,101,0.9)",
          } as ViewStyle}>
            <T size={18} w={700} color="#3a160a">{step === 0 ? "يلا نبدي" : "التالي"}</T>
            <View style={{ width: 30, height: 30, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(58,22,10,0.12)" }}>
              <T size={16} w={700} color="#3a160a" lh={1.2}>←</T>
            </View>
          </Press>
        </View>
      )}
    </View>
  );
}

function slideIn(dir: number) {
  return () => {
    "worklet";
    return {
      initialValues: { opacity: 0, transform: [{ translateX: dir * -60 }] },
      animations: { opacity: withTiming(1, { duration: 260 }), transform: [{ translateX: withSpring(0, { stiffness: 260, damping: 30 }) }] },
    };
  };
}

function Dot({ on }: { on: boolean }) {
  const st = useAnimatedStyle(() => ({ width: withSpring(on ? 22 : 7, { stiffness: 420, damping: 34 }), opacity: withTiming(on ? 1 : 0.35) }), [on]);
  return <Animated.View style={[{ height: 7, borderRadius: 9, backgroundColor: "#fff" }, st]} />;
}

/** ١. ترحيب بسيط */
function Hello() {
  return (
    <View style={{ alignItems: "center", gap: 6 }}>
      <View style={{ width: 132, height: 132, alignItems: "center", justifyContent: "center", marginBottom: 26 }}>
        {[0, 1, 2].map((i) => <Ring key={i} delay={i * 1000} />)}
        <Animated.View entering={FadeIn.springify().stiffness(260).damping(16)} style={{
          width: 112, height: 112, borderRadius: 36, alignItems: "center", justifyContent: "center",
          backgroundImage: "linear-gradient(150deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))",
          boxShadow: "inset 0px 1px 0px rgba(255,255,255,0.2), 0px 24px 50px -20px rgba(0,0,0,0.6)",
        } as ViewStyle}>
          <BrandMark size={54} color="#f2c46d" />
        </Animated.View>
      </View>
      <Animated.View entering={FadeIn.delay(200)}>
        <T display size={40} lh={1.18} color="#fff" align="center">زياراتك</T>
        <GradientText display size={40} lh={1.18} align="center" gradient="linear-gradient(90deg, #f6b49c, #f2c46d)">صارت هدايا</GradientText>
      </Animated.View>
      <Animated.View entering={FadeIn.delay(300)} style={{ maxWidth: 300, marginTop: 8 }}>
        <T size={16} lh={1.7} color="rgba(226,240,242,0.72)" align="center">بطاقات الولاء مال محلاتك المفضلة، كلها بمكان واحد على موبايلك.</T>
      </Animated.View>
    </View>
  );
}

function Ring({ delay }: { delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withDelay(delay, withRepeat(withTiming(1, { duration: 3000, easing: Easing.out(Easing.ease) }), -1, false)); }, [delay, p]);
  const st = useAnimatedStyle(() => ({ opacity: 0.35 * (1 - p.value), transform: [{ scale: 1 + 0.5 * p.value }] }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", inset: 0, borderRadius: 40, borderWidth: 1.5, borderColor: "rgba(242,196,109,0.5)" }, st]} />;
}

/** ٢. شلون يشتغل: بطاقة تنختم قدامك، وثلاث خطوات */
function How() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((v) => (v >= TOTAL + 3 ? 0 : v + 1)), 560);
    return () => clearInterval(t);
  }, []);
  const filled = Math.min(n, TOTAL);
  const done = n >= TOTAL;
  const steps: [React.ReactNode, string, string][] = [
    [<QrIcon key="q" size={18} color="#f6b49c" />, "امسح رمز المحل", "تلگاه عالكاونتر، وتنضم ببطاقته بثانية"],
    [<StampIcon key="s" size={18} color="#f6b49c" />, "اجمع أختامك", "كل زيارة ختم، والكاشير يختملك من موبايله"],
    [<GiftIcon key="g" size={18} color="#f6b49c" />, "استلم هديتك", "تكمل الأختام، وهديتك تنتظرك بالمحل"],
  ];
  return (
    <View style={{ gap: 16 }}>
      <View style={{
        borderRadius: 24, padding: 18, gap: 18, marginBottom: 8,
        backgroundImage: "linear-gradient(150deg, rgba(255,255,255,0.12), rgba(255,255,255,0.04))",
        boxShadow: "inset 0px 1px 0px rgba(255,255,255,0.16), inset 0px 0px 0px 1px rgba(255,255,255,0.07), 0px 24px 50px -26px rgba(0,0,0,0.6)",
      } as ViewStyle}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(242,154,124,0.18)" }}>
            <StoreIcon size={20} color="#f6b49c" />
          </View>
          <View style={{ flex: 1 }}>
            <T size={16} w={700} color="#fff">بطاقة الولاء</T>
            <T size={12} color="rgba(255,255,255,0.6)">كل ٥ أختام = هدية</T>
          </View>
          <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.2)" }}>
            <T size={13} color="rgba(255,255,255,0.8)"><T size={15} w={700} color="#fff">{toAr(filled)}</T> من {toAr(TOTAL)}</T>
          </View>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 12, paddingHorizontal: 6 }}>
          {Array.from({ length: TOTAL }, (_, i) => {
            const on = i < filled;
            const last = i === TOTAL - 1;
            return (
              <View key={i} style={{ width: 46, height: 46, borderRadius: 999, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderStyle: last ? "solid" : "dashed", borderColor: last ? "#e6b04a" : "rgba(255,255,255,0.3)" }}>
                {!on && last && <GiftIcon size={14} color="#e6b04a" />}
                {on && (
                  <Animated.View entering={inkIn} exiting={ZoomOut.duration(200)} style={{
                    position: "absolute", inset: -1, borderRadius: 999, alignItems: "center", justifyContent: "center",
                    ...(last ? { backgroundImage: "linear-gradient(135deg, #f2c46d, #e6b04a)", boxShadow: "0px 0px 0px 4px rgba(230,176,74,0.22)" } : { backgroundColor: "#f29a7c", boxShadow: "0px 4px 10px -3px rgba(0,0,0,0.4)" }),
                  } as ViewStyle}>
                    {last ? <GiftIcon size={15} color="#3a2605" /> : <StampIcon size={14} color="#3a160a" />}
                  </Animated.View>
                )}
              </View>
            );
          })}
        </View>
        {done && (
          <Animated.View entering={FadeIn.springify().stiffness(420).damping(18)} style={{
            position: "absolute", bottom: -16, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6,
            paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: "#fff", boxShadow: "0px 10px 24px -10px rgba(0,0,0,0.6)",
          } as ViewStyle}>
            <GiftIcon size={15} color="#e6b04a" />
            <T size={13} w={800} color="#3a2605">هديتك جاهزة</T>
          </Animated.View>
        )}
      </View>

      <T display size={24} color="#fff" style={{ marginTop: 6 }}>شلون يشتغل؟</T>
      <View style={{ gap: 10 }}>
        {steps.map(([ic, t, d], i) => (
          <Animated.View key={i} entering={FadeIn.delay(150 + i * 80)} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", boxShadow: "inset 0px 0px 0px 1px rgba(255,255,255,0.07)" } as ViewStyle}>
            <View style={{ width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(242,154,124,0.16)" }}>{ic}</View>
            <View style={{ flex: 1 }}>
              <T size={15} w={700} color="#fff">{t}</T>
              <T size={13} color="rgba(226,240,242,0.62)" style={{ marginTop: 2 }}>{d}</T>
            </View>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

const inkIn = () => {
  "worklet";
  const sp = { stiffness: 600, damping: 16 };
  return {
    initialValues: { opacity: 0, transform: [{ scale: 2.2 }, { rotate: "-25deg" }] },
    animations: { opacity: withTiming(1, { duration: 120 }), transform: [{ scale: withSpring(1, sp) }, { rotate: withSpring("0deg", sp) }] },
  };
};

/** ٣. التطبيق للزبون: بطاقات بالجيب وعنوان. الزر والدخول للمتجر تحت (JoinActions).
 *  ماكو أي كلام عن إنشاء حساب متجر: التطبيق ما يبيع اشتراكات (شرط App Store). */
function Join() {
  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width: 290, height: 190, alignItems: "center", justifyContent: "center", marginBottom: 22 }}>
        <View style={[cardBox, { transform: [{ rotate: "-8deg" }, { translateX: -26 }, { translateY: 14 }], opacity: 0.75, backgroundImage: "linear-gradient(140deg, #6b3d2e, #3e2218)" } as ViewStyle]} />
        <View style={[cardBox, { transform: [{ rotate: "6deg" }, { translateX: 24 }, { translateY: 6 }], opacity: 0.85, backgroundImage: "linear-gradient(140deg, #2f6f63, #1b4a42)" } as ViewStyle]} />
        <Animated.View entering={FadeIn.springify().stiffness(260).damping(18)} style={[cardBox, {
          justifyContent: "space-between",
          backgroundImage: "linear-gradient(140deg, #2e5e69, #1a3d46)",
          boxShadow: "inset 0px 1px 0px rgba(255,255,255,0.2), inset 0px 0px 0px 1px rgba(255,255,255,0.1), 0px 24px 40px -20px rgba(0,0,0,0.6)",
        } as ViewStyle]}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <T size={15} w={700} color="#fff">مقهى الشط</T>
            <T size={12} color="rgba(255,255,255,0.7)"><T size={14} w={700} color="#fff">{toAr(3)}</T> من {toAr(5)}</T>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "center", gap: 8 }}>
            {Array.from({ length: 5 }, (_, i) => {
              const last = i === 4;
              return i < 3 ? (
                <Animated.View key={i} entering={FadeIn.delay(380 + i * 140).springify().stiffness(600).damping(16)} style={{ width: 30, height: 30, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: "#f29a7c" }}>
                  <StampIcon size={13} color="#3a160a" />
                </Animated.View>
              ) : (
                <View key={i} style={{ width: 30, height: 30, borderRadius: 999, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderStyle: last ? "solid" : "dashed", borderColor: last ? "#e6b04a" : "rgba(255,255,255,0.4)" }}>
                  {last && <GiftIcon size={12} color="#e6b04a" />}
                </View>
              );
            })}
          </View>
        </Animated.View>
      </View>
      <Animated.View entering={FadeIn.delay(200)}>
        <T display size={32} lh={1.35} color="#fff" align="center">أختامك وهداياك</T>
        <GradientText display size={32} lh={1.35} align="center" gradient="linear-gradient(90deg, #f6b49c, #f2c46d)">كلها بجيبك</GradientText>
      </Animated.View>
      <Animated.View entering={FadeIn.delay(300)} style={{ maxWidth: 310, marginTop: 8 }}>
        <T size={15} lh={1.7} color="rgba(226,240,242,0.72)" align="center">سجّل برقم هاتفك وابدأ تجمع أختامك من محلاتك المفضلة.</T>
      </Animated.View>
    </View>
  );
}

const cardBox: ViewStyle = { position: "absolute", width: 250, height: 150, borderRadius: 22, padding: 16 };

/** زر الزبون، وتحته جملة صغيرة لدخول حساب متجر موجود (مو إنشاء) */
function JoinActions() {
  return (
    <Animated.View entering={FadeIn.delay(150)} style={{ gap: 14 }}>
      <Press onPress={() => router.push("/login" as never)} scale={0.97} haptic style={{
        minHeight: 60, borderRadius: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
        backgroundImage: "linear-gradient(180deg, #f3a98f, #f29a7c)", boxShadow: "inset 0px 1px 0px rgba(255,255,255,0.35), 0px 12px 24px -14px rgba(236,133,101,0.9)",
      } as ViewStyle}>
        <T size={18} w={700} color="#3a160a">سجّل برقم هاتفك</T>
        <View style={{ width: 30, height: 30, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(58,22,10,0.12)" }}>
          <T size={16} w={700} color="#3a160a" lh={1.2}>←</T>
        </View>
      </Press>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 14 }}>
        {["مجاني", "رمز على واتساب", "بدون كلمة سر"].map((t) => (
          <T key={t} size={13} color="rgba(226,240,242,0.62)">✓ {t}</T>
        ))}
      </View>
      <Pressable onPress={() => router.push("/staff-login" as never)} hitSlop={10} style={{ flexDirection: "row", justifyContent: "center", gap: 4, paddingVertical: 4 }}>
        <T size={14} color="rgba(226,240,242,0.6)">عندك حساب متجر؟</T>
        <T size={14} w={600} color="#fff" style={{ textDecorationLine: "underline", textDecorationColor: "rgba(255,255,255,0.35)" }}>سجّل دخولك</T>
      </Pressable>
    </Animated.View>
  );
}
