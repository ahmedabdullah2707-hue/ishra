import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { Platform, Pressable, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing, FadeIn, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming, ZoomOut,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BrandMark, GiftIcon, QrIcon, StampIcon, StoreIcon, UserIcon } from "@/components/Icons";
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

/** ثلاث شاشات: ترحيب بسيط، شلون يشتغل التطبيق، واختيار نوع الحساب (نفس Intro بالموقع) */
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
      <View pointerEvents="none" style={{ position: "absolute", width: 300, height: 300, top: -60, left: -90, borderRadius: 999, backgroundColor: "rgba(242,154,124,0.22)", filter: "blur(70px)" } as ViewStyle} />
      <View pointerEvents="none" style={{ position: "absolute", width: 280, height: 280, bottom: "10%", right: -120, borderRadius: 999, backgroundColor: "rgba(111,184,196,0.16)", filter: "blur(70px)" } as ViewStyle} />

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
            {step === 2 && <Choose />}
          </Animated.View>
        </View>
      </GestureDetector>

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

/** ٣. اختيار نوع الحساب (بدون «سجّل محلك»: التطبيق ما يبيع اشتراكات) */
function Choose() {
  const opts = [
    { main: true, ic: <UserIcon size={24} color="#3a160a" />, t: "أنا زبون", d: "سجّل برقم هاتفك، واجمع أختامك وهداياك", href: "/login" },
    { main: false, ic: <StoreIcon size={24} color="#fff" />, t: "صاحب محل أو كاشير", d: "ادخل لحساب محلك وابدأ تختم للزبائن", href: "/staff-login" },
  ] as const;
  return (
    <View style={{ gap: 8 }}>
      <T display size={30} color="#fff" style={{ marginTop: 6 }}>شلون تريد تدخل؟</T>
      <T size={15} color="rgba(226,240,242,0.68)" style={{ marginBottom: 14 }}>اختار حسابك حتى نوديك للمكان الصح.</T>
      <View style={{ gap: 12 }}>
        {opts.map((o, i) => (
          <Animated.View key={o.t} entering={FadeIn.delay(50 + i * 70)}>
            <Press onPress={() => router.push(o.href as never)} scale={0.98} haptic style={{
              flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 18, paddingHorizontal: 16, borderRadius: 22,
              ...(o.main
                ? { backgroundImage: "linear-gradient(140deg, #f6ad91, #f29a7c)", boxShadow: "0px 18px 36px -18px rgba(242,154,124,0.8), inset 0px 1px 0px rgba(255,255,255,0.4)" }
                : { backgroundColor: "rgba(255,255,255,0.07)", boxShadow: "inset 0px 0px 0px 1px rgba(255,255,255,0.1)" }),
            } as ViewStyle}>
              <View style={{ width: 50, height: 50, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: o.main ? "rgba(58,22,10,0.12)" : "rgba(255,255,255,0.12)" }}>{o.ic}</View>
              <View style={{ flex: 1 }}>
                <T size={17} w={700} color={o.main ? "#3a160a" : "#fff"}>{o.t}</T>
                <T size={13} lh={1.5} color={o.main ? "#3a160a" : "#fff"} style={{ opacity: 0.72, marginTop: 3 }}>{o.d}</T>
              </View>
              <T size={20} color={o.main ? "#3a160a" : "#fff"} style={{ opacity: 0.7 }}>←</T>
            </Press>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}
