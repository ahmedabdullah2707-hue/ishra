/** حسابي (نفس ProfileForm بالموقع) + حذف الحساب (مطلوب من Apple) */
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import Constants from "expo-constants";
import { Linking, Platform, View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from "react-native-reanimated";
import { HeroGreen } from "@/components/Hero";
import { BellIcon, ChevronIcon, EditIcon, GiftIcon, LogoutIcon, ShieldIcon, SparkleIcon, WalletIcon, AlertIcon } from "@/components/Icons";
import { CountUp } from "@/components/Stats";
import { T } from "@/components/T";
import { SunMoon } from "@/components/ThemeToggle";
import { Btn, Card, Input, Item, Press, Screen, Sheet, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { forgetPushToken, usePush, type PushState } from "@/lib/push";
import { setToken } from "@/lib/session";
import type { WalletCard } from "@/lib/types";
import { ThemePicker } from "@/components/ThemePicker";
import { wallet } from "@/lib/wallet-store";
import { useTheme } from "@/theme/theme";

const PRIVACY_URL = `${(Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? "https://loyalty.gvr1.com"}/privacy`;

const displayPhone = (p: string) => {
  const local = "0" + p.slice(3);
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
};

export default function ProfileScreen() {
  const { c, mode, pref } = useTheme();
  const toast = useToast();
  const [me, setMe] = useState<{ name: string | null; phone: string } | null>(null);
  const [cards, setCards] = useState<WalletCard[]>([]);
  const [stats, setStats] = useState<{ visits: number; visits_30: number; rewards: number } | null>(null);
  const [name, setName] = useState("");
  const [edit, setEdit] = useState(false);
  const [bye, setBye] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [look, setLook] = useState(false);
  const [del, setDel] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await api<{ me: { name: string | null; phone: string }; cards: WalletCard[]; stats: { visits: number; visits_30: number; rewards: number } }>("/api/app/home");
    if (r.ok) {
      setMe(r.data.me);
      setCards(r.data.cards);
      setStats(r.data.stats);
      setName(r.data.me.name ?? "");
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const initial = me?.name ?? "";
  const stamps = cards.reduce((n, x) => n + x.stamps, 0);

  async function save() {
    setBusy(true);
    const r = await api("/api/me", { name }, "PATCH");
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    setEdit(false);
    toast("تم حفظ الاسم");
    load();
  }
  async function logout() {
    await forgetPushToken().catch(() => {});
    await api("/api/auth/logout", {});
    wallet.clear();
    await setToken("customer", null);
    router.replace("/welcome");
  }
  async function deleteAccount() {
    setBusy(true);
    await forgetPushToken().catch(() => {});
    const r = await api("/api/me", {}, "DELETE");
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    wallet.clear();
    await setToken("customer", null);
    setDel(false);
    router.replace("/welcome");
  }

  const rows: [React.ReactNode, string, () => void, string?][] = [
    [<EditIcon key="e" size={20} color={c.brandText} />, "تعديل الاسم", () => setEdit(true), initial || "بدون اسم"],
    [<WalletIcon key="w" size={20} color={c.brandText} />, "بطاقاتي", () => router.navigate("/(customer)"), `${cards.length}`],
    [<GiftIcon key="g" size={20} color={c.brandText} />, "مكافآتي", () => router.navigate("/rewards")],
    [<SunMoon key="t" dark={mode === "dark"} size={20} color={c.brandText} />, "المظهر", () => setLook(true), pref === "system" ? "حسب الجهاز" : pref === "dark" ? "ليلي" : "نهاري"],
    [<ShieldIcon key="p" size={20} color={c.brandText} />, "الخصوصية وبياناتي", () => setPrivacy(true)],
    [<SparkleIcon key="h" size={20} color={c.brandText} />, "المساعدة والشكاوي", () => router.push("/help")],
  ];

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <HeroGreen style={{ paddingTop: 30, paddingBottom: 64 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Avatar letter={(initial || "م").slice(0, 1)} />
            <View style={{ flex: 1 }}>
              <T display w={700} size={30} lh={1.25} color="#fff">{initial || "حسابي"}</T>
              <T color="rgba(255,255,255,0.7)" style={{ writingDirection: "ltr", textAlign: "right" }}>{me ? displayPhone(me.phone) : " "}</T>
            </View>
          </View>
        </HeroGreen>
        <View style={{ marginTop: -36, zIndex: 2 }}>
          <Animated.View entering={rise(150)} style={{ flexDirection: "row", borderRadius: 24, paddingVertical: 16, paddingHorizontal: 6, backgroundColor: c.paper, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
            {([[stamps, "ختم هسه"], [stats?.visits_30 ?? 0, "زيارة هالشهر"], [stats?.visits ?? 0, "كل زياراتك"], [stats?.rewards ?? 0, "هدية ربحتها"]] as const).map(([v, l], i) => (
              <View key={l} style={{ flex: 1, alignItems: "center", gap: 2, borderStartWidth: i ? 1 : 0, borderColor: c.line }}>
                <T display size={24} color={i === 3 ? c.coral2 : c.ink}><CountUp value={v} /></T>
                <T size={12} tone="ink2" lh={1.5}>{l}</T>
              </View>
            ))}
          </Animated.View>
        </View>

        <View style={{ marginTop: 18, backgroundColor: c.paper, borderRadius: 22, overflow: "hidden", boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
          {rows.map(([ic, label, fn, hint], i) => (
            <Item key={i} i={i}>
              <MenuItem icon={ic} label={label} hint={hint} onPress={fn} first={i === 0} />
            </Item>
          ))}
        </View>

        <Animated.View entering={rise(300, 12)} style={{ marginTop: 14 }}>
          <Card style={{ paddingVertical: 14, paddingHorizontal: 16 }}>
            <PushSetting />
          </Card>
        </Animated.View>

        <Btn kind="secondary" onPress={() => setBye(true)} style={{ marginTop: 16 }} icon={() => <LogoutIcon size={20} color={c.danger} />}>
          <T w={700} color={c.danger}>تسجيل الخروج</T>
        </Btn>
        <Press onPress={() => setDel(true)} scale={0.97} style={{ marginTop: 10, alignSelf: "center", paddingVertical: 8, paddingHorizontal: 12 }}>
          <T size={13} tone="ink3" align="center">حذف الحساب</T>
        </Press>
        <View style={{ marginTop: 8, flexDirection: "row", justifyContent: "center", gap: 4 }}>
          <T size={13} tone="ink2">عندك حساب متجر؟</T>
          <Press onPress={() => router.push("/staff-login")} scale={0.95}>
            <T size={13} w={600} color={c.forest700}>سجّل دخولك</T>
          </Press>
        </View>
      </Screen>

      <Sheet open={edit} onClose={() => setEdit(false)} title="تعديل الاسم">
        <View style={{ gap: 12 }}>
          <Input value={name} onChangeText={setName} autoFocus placeholder="الاسم" onSubmitEditing={() => name.trim().length >= 2 && save()} />
          <Btn loading={busy} disabled={name.trim().length < 2} onPress={save}>حفظ</Btn>
        </View>
      </Sheet>

      <Sheet open={bye} onClose={() => setBye(false)} title="تطلع من حسابك؟">
        <View style={{ gap: 12 }}>
          <T tone="ink2">بطاقاتك وأختامك محفوظة. ترجع لها بأي وقت برقم هاتفك.</T>
          <Btn kind="danger" onPress={logout}>إي، سجّل خروج</Btn>
          <Btn kind="ghost" onPress={() => setBye(false)}>لا، رجوع</Btn>
        </View>
      </Sheet>

      <Sheet open={del} onClose={() => setDel(false)} title="حذف الحساب نهائياً؟">
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start", backgroundColor: c.dangerBg, borderRadius: 14, padding: 12 }}>
            <AlertIcon size={20} color={c.danger} />
            <T size={14} color={c.danger} style={{ flex: 1 }}>راح ينمسح اسمك ورقمك وإشعاراتك وشكاويك، وتروح كل أختامك وهداياك. ما نكدر نرجعها بعدين.</T>
          </View>
          <T size={13} tone="ink2">المحلات تبقى عندها أرقام زيارات بدون أي معلومة عنك.</T>
          <Btn kind="danger" loading={busy} onPress={deleteAccount}>إي، احذف حسابي</Btn>
          <Btn kind="ghost" onPress={() => setDel(false)}>لا، رجوع</Btn>
        </View>
      </Sheet>

      <Sheet open={look} onClose={() => setLook(false)} title="المظهر">
        <ThemePicker />
        <T size={13} tone="ink2" style={{ marginTop: 13 }}>«حسب الجهاز» يتبدل تلقائياً مع وضع موبايلك بالليل والنهار.</T>
      </Sheet>

      <Sheet open={privacy} onClose={() => setPrivacy(false)} title="الخصوصية وبياناتي">
        <View style={{ gap: 12 }}>
          {[
            "كل محل يشوف زياراتك عنده هو فقط، وما يشوف نشاطك بالمحلات الثانية.",
            "رقمك يظهر للمحل مخفي جزئياً. ما نبيع بياناتك لأي أحد.",
            "العروض تظهر بالتطبيق فقط، وتكدر تتجاهلها.",
          ].map((t) => (
            <View key={t} style={{ backgroundColor: c.paper, borderRadius: 18, padding: 14, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
              <T size={13} lh={1.8}>{t}</T>
            </View>
          ))}
          <Btn kind="ghost" sm onPress={() => Linking.openURL(PRIVACY_URL)}>سياسة الخصوصية كاملة</Btn>
        </View>
      </Sheet>
    </View>
  );
}

function MenuItem({ icon, label, hint, onPress, first }: { icon: React.ReactNode; label: string; hint?: string; onPress: () => void; first: boolean }) {
  const { c } = useTheme();
  return (
    <Press onPress={onPress} scale={0.99} style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 15, paddingHorizontal: 16, borderTopWidth: first ? 0 : 1, borderColor: c.line }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.brandTint, alignItems: "center", justifyContent: "center" }}>{icon}</View>
      <T size={15} style={{ flex: 1 }}>{label}</T>
      {hint ? <T size={13} tone="ink2">{hint}</T> : null}
      <ChevronIcon size={18} color={c.ink3} />
    </Press>
  );
}

function Avatar({ letter }: { letter: string }) {
  const { c } = useTheme();
  const s = useSharedValue(0), r = useSharedValue(-40);
  useEffect(() => {
    const sp = { stiffness: 400, damping: 15 };
    s.value = withSpring(1, sp);
    r.value = withSpring(0, sp);
  }, [s, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: `${r.value}deg` }] }));
  return (
    <Animated.View style={[{ width: 70, height: 70, borderRadius: 35, backgroundColor: c.gold2, alignItems: "center", justifyContent: "center", boxShadow: "0px 0px 0px 4px rgba(255,255,255,.15)" } as ViewStyle, st]}>
      <T size={28} w={700} color={c.forest950} lh={1.2}>{letter}</T>
    </Animated.View>
  );
}

/** إشعارات الموبايل (نفس PushSetting بالموقع) */
function PushSetting() {
  const { c } = useTheme();
  const { state, busy, enable, disable } = usePush();
  const on = state === "on";
  const hint: Record<PushState, string> = {
    loading: "…",
    unsupported: Platform.OS === "web" ? "هذا المتصفح ما يدعم الإشعارات. جرّب كروم أو سفاري." : "الإشعارات ما تشتغل على هذا الجهاز.",
    "ios-install": "ضيف التطبيق للشاشة الرئيسية من زر المشاركة بسفاري، وافتحه من هناك وفعّلها.",
    denied: Platform.OS === "web" ? "الإشعارات ممنوعة بالمتصفح. فعّلها من إعدادات الموقع." : "الإشعارات ممنوعة من إعدادات الموبايل. فعّلها من الإعدادات ← AUMI Card.",
    off: "توصلك العروض والتذكيرات حتى لو التطبيق مسكّر.",
    on: "مفعّلة على هذا الجهاز.",
  };
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.brandTint, alignItems: "center", justifyContent: "center" }}>
          <BellIcon size={20} active={on} color={c.brandText} />
        </View>
        <View style={{ flex: 1 }}>
          <T w={700}>إشعارات الموبايل</T>
          <T size={13} tone="ink2">{hint[state]}</T>
        </View>
      </View>
      {(state === "off" || state === "on") && (
        <Btn sm kind={on ? "ghost" : "primary"} disabled={busy} onPress={on ? disable : enable}>{busy ? "…" : on ? "إطفاء" : "تفعيل"}</Btn>
      )}
    </View>
  );
}

const rise = (delay: number, dy = 20) => () => {
  "worklet";
  return {
    initialValues: { opacity: 0, transform: [{ translateY: dy }] },
    animations: { opacity: withDelay(delay, withTiming(1, { duration: 300 })), transform: [{ translateY: withDelay(delay, withSpring(0)) }] },
  };
};
