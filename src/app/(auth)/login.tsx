import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, TextInput, View, type TextInputInstance, type ViewStyle } from "react-native";
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeroGreen } from "@/components/Hero";
import { ArrowIcon, BrandMark, PhoneIcon, ShieldIcon, UserIcon } from "@/components/Icons";
import { T } from "@/components/T";
import { Alert, Btn, Card, IconBtn, Input, Screen, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { setToken } from "@/lib/session";
import { alpha } from "@/lib/color";
import { useTheme } from "@/theme/theme";

type Step = "phone" | "code" | "name";
const ORDER: Step[] = ["phone", "code", "name"];

/** دخول الزبون برقم الهاتف (نفس LoginFlow بالموقع) */
export default function Login() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { c } = useTheme();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>("phone");
  const [dir, setDir] = useState(1);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<TextInputInstance>(null);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const go = (s: Step) => {
    setDir(ORDER.indexOf(s) >= ORDER.indexOf(step) ? 1 : -1);
    setError(null);
    setStep(s);
  };
  const fail = (m: string) => {
    setError(m);
    shakeX.value = withSequence(withTiming(-10, { duration: 70 }), withTiming(10, { duration: 70 }), withTiming(-6, { duration: 70 }), withTiming(6, { duration: 70 }), withTiming(0, { duration: 70 }));
  };

  async function send() {
    setBusy(true);
    const r = await api<{ devCode?: string }>("/api/auth/otp/send", { phone });
    setBusy(false);
    if (!r.ok) return fail(r.error);
    setDevCode(r.data.devCode ?? null);
    setCode("");
    go("code");
    setWait(60);
    setTimeout(() => codeRef.current?.focus(), 350);
  }

  async function verify(v = code) {
    setBusy(true);
    const r = await api<{ needsName: boolean; token?: string }>("/api/auth/otp/verify", { phone, code: v });
    setBusy(false);
    if (!r.ok) {
      setCode("");
      return fail(r.error);
    }
    if (r.data.token) await setToken("customer", r.data.token);
    if (r.data.needsName) go("name");
    else finish();
  }

  async function saveName() {
    setBusy(true);
    const r = await api("/api/me", { name }, "PATCH");
    setBusy(false);
    if (!r.ok) return fail(r.error);
    toast(`أهلاً ${name.trim()}! 👋`);
    finish();
  }

  const finish = () => router.replace((next && next.startsWith("/") ? next : "/(customer)") as never);

  const icon = step === "phone" ? <PhoneIcon size={30} active color={c.brandText} /> : step === "code" ? <ShieldIcon size={30} color={c.brandText} /> : <UserIcon size={30} active color={c.brandText} />;
  const shakeSt = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));

  return (
    <Screen bare>
      <HeroGreen style={{ paddingTop: 16 + insets.top, paddingBottom: 70, marginTop: -insets.top }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <IconBtn dark label="رجوع" onPress={() => (step === "phone" ? (router.canGoBack() ? router.back() : router.replace("/welcome" as never)) : go(step === "name" ? "code" : "phone"))}>
            <ArrowIcon back size={22} color="#fff" />
          </IconBtn>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 32, height: 32, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.14)" }}>
              <BrandMark size={18} color={c.gold2} />
            </View>
            <T display size={18} color="#fff">ختّومة</T>
          </View>
        </View>
        {/* مؤشر الخطوات */}
        <View style={{ flexDirection: "row", gap: 6, marginTop: 22 }}>
          {ORDER.map((s) => <StepDot key={s} on={s === step} done={ORDER.indexOf(s) <= ORDER.indexOf(step)} />)}
        </View>
      </HeroGreen>

      <View style={{ marginTop: -36 }}>
        <Animated.View style={shakeSt}>
          <Card pad={22} style={{ overflow: "hidden" }}>
            <Animated.View key={`i-${step}`} entering={iconIn} style={{ width: 60, height: 60, borderRadius: 20, backgroundColor: c.brandTint, alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
              {icon}
            </Animated.View>

            <Animated.View key={step} entering={slide(dir)} style={{ gap: 12 }}>
              {step === "phone" && (
                <>
                  <T display size={28} lh={1.25}>سجّل برقم هاتفك</T>
                  <T tone="ink2" style={{ marginBottom: 4 }}>يوصلك رمز تأكيد على واتساب. ما نطلب أي معلومات ثانية.</T>
                  <PhoneBox value={phone} onChange={setPhone} onSubmit={() => phone.replace(/\D/g, "").length >= 10 && send()} />
                  <Err e={error} />
                  <Btn loading={busy} disabled={phone.replace(/\D/g, "").length < 10} onPress={send} iconEnd={(col) => <ArrowIcon size={18} color={col} />}>أرسل الرمز</Btn>
                </>
              )}

              {step === "code" && (
                <>
                  <T display size={28} lh={1.25}>اكتب الرمز</T>
                  <T tone="ink2" style={{ marginBottom: 4 }}>
                    أرسلنا ٦ أرقام إلى <T w={600} style={{ writingDirection: "ltr" }}>{phone}</T>
                  </T>
                  {devCode && <Alert kind="warn">وضع التجربة: الرمز {devCode}</Alert>}
                  <OtpBoxes value={code} inputRef={codeRef} onChange={(v) => { setCode(v); if (v.length === 6) verify(v); }} />
                  <Err e={error} />
                  <Btn loading={busy} disabled={code.length !== 6} onPress={() => verify()}>تأكيد</Btn>
                  <Btn kind="ghost" disabled={wait > 0 || busy} onPress={send}>{wait > 0 ? `إعادة الإرسال بعد ${wait} ثانية` : "ما وصلني؟ أعد الإرسال"}</Btn>
                </>
              )}

              {step === "name" && (
                <>
                  <T display size={28} lh={1.25}>شنو اسمك؟</T>
                  <T tone="ink2" style={{ marginBottom: 4 }}>حتى يناديك المحل باسمك. تكدر تتخطى.</T>
                  <Input value={name} onChangeText={setName} placeholder="الاسم" autoFocus returnKeyType="done" onSubmitEditing={() => name.trim().length >= 2 && saveName()} />
                  <Err e={error} />
                  <Btn loading={busy} disabled={name.trim().length < 2} onPress={saveName}>يلا نبدأ</Btn>
                  <Btn kind="ghost" onPress={finish}>تخطي</Btn>
                </>
              )}
            </Animated.View>
          </Card>
        </Animated.View>
      </View>
    </Screen>
  );
}

const iconIn = () => {
  "worklet";
  const sp = { stiffness: 500, damping: 18 };
  return {
    initialValues: { opacity: 0, transform: [{ scale: 0.4 }, { rotate: "-20deg" }] },
    animations: { opacity: withTiming(1, { duration: 150 }), transform: [{ scale: withSpring(1, sp) }, { rotate: withSpring("0deg", sp) }] },
  };
};
function slide(dir: number) {
  return () => {
    "worklet";
    return {
      initialValues: { opacity: 0, transform: [{ translateX: dir * -40 }] },
      animations: { opacity: withTiming(1, { duration: 220 }), transform: [{ translateX: withSpring(0, { stiffness: 380, damping: 32 }) }] },
    };
  };
}

function StepDot({ on, done }: { on: boolean; done: boolean }) {
  const st = useAnimatedStyle(() => ({ width: withSpring(on ? 28 : 8, { stiffness: 420, damping: 34 }), backgroundColor: withTiming(done ? "#e5b873" : "rgba(255,255,255,0.25)") }), [on, done]);
  return <Animated.View style={[{ height: 8, borderRadius: 8 }, st]} />;
}

function Err({ e }: { e: string | null }) {
  return e ? <Animated.View entering={FadeIn} exiting={FadeOut}><Alert>{e}</Alert></Animated.View> : null;
}

/** حقل الرقم: +964 ثابتة والرقم من اليسار (.search بالموقع) */
function PhoneBox({ value, onChange, onSubmit }: { value: string; onChange: (v: string) => void; onSubmit: () => void }) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{
      flexDirection: "row-reverse", alignItems: "center", gap: 10, backgroundColor: c.paper, borderRadius: 16, paddingHorizontal: 14, minHeight: 58,
      boxShadow: focus ? `0px 0px 0px 2px ${c.forest700}, 0px 0px 0px 6px ${alpha(c.forest700, 0.15)}` : `${c.shadowSm}, 0px 0px 0px 1px ${c.line}`,
    } as ViewStyle}>
      <T size={13} w={600} tone="ink2" style={{ writingDirection: "ltr" }}>+964</T>
      <TextInput
        value={value} onChangeText={onChange} onSubmitEditing={onSubmit}
        inputMode="tel" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" autoFocus
        placeholder="0770 123 4567" placeholderTextColor={c.ink3} accessibilityLabel="رقم الهاتف"
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={{ flex: 1, fontSize: 18, letterSpacing: 0.5, color: c.ink, textAlign: "left", writingDirection: "ltr", fontFamily: "IBMPlexSansArabic_400Regular", minWidth: 0, ...(Platform.OS === "web" ? { outlineStyle: "none" } : {}) } as object}
      />
    </View>
  );
}

/** ٦ مربعات للرمز، كل رقم ينطبع بحركة */
function OtpBoxes({ value, onChange, inputRef }: { value: string; onChange: (v: string) => void; inputRef: React.RefObject<TextInputInstance | null> }) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <Pressable onPress={() => inputRef.current?.focus()} style={{ position: "relative" }}>
      <View style={{ flexDirection: "row", direction: "ltr", gap: 8 } as ViewStyle}>
        {Array.from({ length: 6 }, (_, i) => {
          const ch = value[i];
          const active = focus && i === Math.min(value.length, 5);
          return (
            <View key={i} style={{
              flex: 1, height: 58, borderRadius: 16, backgroundColor: c.paper, alignItems: "center", justifyContent: "center",
              boxShadow: active ? `inset 0px 0px 0px 2px ${c.forest700}, 0px 0px 0px 4px ${alpha(c.forest700, 0.18)}` : `inset 0px 0px 0px 1.5px ${c.line}`,
            } as ViewStyle}>
              {ch ? (
                <Animated.View key={ch + i} entering={digitIn}><T size={24} w={700} align="center">{ch}</T></Animated.View>
              ) : active ? <Caret color={c.forest700} /> : null}
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric" keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6}
        accessibilityLabel="رمز التحقق" caretHidden
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={{ position: "absolute", inset: 0, opacity: 0.01, fontSize: 16, color: "transparent" }}
      />
    </Pressable>
  );
}

const digitIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 14 }] }, animations: { opacity: withTiming(1, { duration: 160 }), transform: [{ translateY: withSpring(0, { stiffness: 500, damping: 30 }) }] } };
};

function Caret({ color }: { color: string }) {
  const o = useSharedValue(1);
  useEffect(() => { o.value = withRepeat(withSequence(withTiming(0, { duration: 500 }), withTiming(1, { duration: 500 })), -1); }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width: 2, height: 26, borderRadius: 2, backgroundColor: color }, st]} />;
}
