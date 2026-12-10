import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeroGreen } from "@/components/Hero";
import { ArrowIcon, ShieldIcon, StampIcon } from "@/components/Icons";
import { T } from "@/components/T";
import { Alert, Btn, Card, Field, IconBtn, Input, Screen } from "@/components/ui";
import { api } from "@/lib/api";
import { setToken } from "@/lib/session";
import { useTheme } from "@/theme/theme";

export const BLOCKED = "الحساب غير مفعّل، تواصل مع الإدارة";

/** دخول المحل (المدير والكاشير) — نفس StaffLogin بالموقع */
export default function StaffLogin() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const { blocked } = useLocalSearchParams<{ blocked?: string }>();
  const [error, setError] = useState<string | null>(blocked ? BLOCKED : null);
  const [busy, setBusy] = useState(false);
  const shakeX = useSharedValue(0);
  const shakeSt = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));

  async function submit() {
    setBusy(true);
    setError(null);
    const r = await api<{ role: "manager" | "cashier"; token?: string }>("/api/staff/login", { phone, password });
    setBusy(false);
    if (!r.ok) {
      shakeX.value = withSequence(withTiming(-10, { duration: 70 }), withTiming(10, { duration: 70 }), withTiming(-6, { duration: 70 }), withTiming(6, { duration: 70 }), withTiming(0, { duration: 70 }));
      // المحل موقوف: رسالة محايدة بلا أي كلام عن اشتراك أو دفع (شرط App Store)
      return setError(r.status === 402 ? BLOCKED : r.error);
    }
    if (r.data.token) await setToken("staff", r.data.token);
    router.replace((r.data.role === "manager" ? "/manager" : "/cashier") as never);
  }

  return (
    <Screen bare>
      <HeroGreen style={{ paddingTop: 20 + insets.top, paddingBottom: 80, marginTop: -insets.top }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <IconBtn dark label="رجوع" onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome" as never))}>
            <ArrowIcon back size={22} color="#fff" />
          </IconBtn>
          <View style={{ borderRadius: 999, paddingVertical: 2, paddingHorizontal: 9, backgroundColor: "rgba(255,255,255,0.12)" }}>
            <T size={12} color="#fff" lh={1.5}>الموظفين</T>
          </View>
        </View>
        <Animated.View entering={stampIn} style={{ width: 70, height: 70, borderRadius: 24, backgroundColor: c.gold2, alignItems: "center", justifyContent: "center", marginTop: 22, marginBottom: 10 }}>
          <StampIcon size={36} color={c.forest950} />
        </Animated.View>
        <T display size={30} lh={1.25} color="#fff" style={{ marginBottom: 4 }}>دخول المحل</T>
        <T color="rgba(255,255,255,0.7)">صاحب المحل يدخل للوحة التحكم، والكاشير لشاشة الختم.</T>
      </HeroGreen>

      <Animated.View style={[{ marginTop: -36 }, shakeSt]}>
        <Card style={{ gap: 12 }}>
          <Field label="رقم الهاتف">
            <Input ltr inputMode="tel" keyboardType="phone-pad" value={phone} onChangeText={setPhone} placeholder="0770 123 4567" autoFocus textContentType="username" />
          </Field>
          <Field label="كلمة المرور">
            <Input ltr secureTextEntry value={password} onChangeText={setPassword} autoComplete="current-password" textContentType="password" onSubmitEditing={() => phone && password && submit()} />
          </Field>
          {error && <Animated.View entering={FadeIn} exiting={FadeOut}><Alert>{error}</Alert></Animated.View>}
          <Btn loading={busy} disabled={!phone || !password} onPress={submit}>دخول</Btn>
          <View style={{ flexDirection: "row", gap: 6, justifyContent: "center", alignItems: "center" }}>
            <ShieldIcon size={16} color={c.ink2} />
            <T size={13} tone="ink2">كل عملية تنسجل باسمك</T>
          </View>
        </Card>
      </Animated.View>
    </Screen>
  );
}

const stampIn = () => {
  "worklet";
  const sp = { stiffness: 400, damping: 14 };
  return {
    initialValues: { transform: [{ scale: 0 }, { rotate: "-30deg" }] },
    animations: { transform: [{ scale: withSpring(1, sp) }, { rotate: withSpring("0deg", sp) }] },
  };
};
