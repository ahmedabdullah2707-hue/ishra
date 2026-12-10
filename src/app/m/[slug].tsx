/** صفحة المحل: يوصلها الزبون من QR على الكاونتر (نفس MerchantView بالموقع) */
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Dots } from "@/components/Hero";
import { CheckIcon, GiftIcon, QrIcon, StampIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { PrizeIcon, defaultPrizeIcon } from "@/components/PrizeIcon";
import { T } from "@/components/T";
import { Btn, Card, Item, PageBar, Screen, Skel, Spinner, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { lookFor, type Stage } from "@/lib/card-design";
import { useTheme } from "@/theme/theme";

type Merchant = {
  slug: string; name: string; category: string; color: string; logo_text: string | null; address: string | null;
  stamps_required: number; reward_text: string; signup_bonus: number; membership_id: string | null;
  stages: (Stage & { stampsRequired: number })[];
};

export default function MerchantScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [d, setD] = useState<{ merchant: Merchant; signedIn: boolean } | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    api<{ merchant: Merchant; signedIn: boolean }>(`/api/app/shop/${encodeURIComponent(slug)}`).then((r) => {
      if (!r.ok) return setMissing(true);
      if (r.data.merchant.membership_id) return router.replace({ pathname: "/card/[id]", params: { id: r.data.merchant.membership_id } });
      setD(r.data);
    });
  }, [slug]);
  if (missing) {
    return (
      <Screen bare sticky>
        <PageBar back="/(customer)" alwaysTitle />
        <Card style={{ marginTop: 20 }}><T tone="ink2" align="center">المحل غير موجود.</T></Card>
      </Screen>
    );
  }
  if (!d) return <Screen bare><Skel h={300} r={36} style={{ marginHorizontal: -18 }} /><Skel h={200} r={26} style={{ marginTop: -36 }} /></Screen>;
  return <MerchantView m={d.merchant} loggedIn={d.signedIn} />;
}

function MerchantView({ m, loggedIn }: { m: Merchant; loggedIn: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const required = m.stages[0]?.stampsRequired ?? m.stamps_required;
  const start = Math.min(m.signup_bonus, required - 1);
  const look = m.stages[0] ? lookFor(m.stages[0], m.color, m.stages.length) : undefined;
  const cards = m.stages.length;
  const prizes = m.stages.flatMap((st) => st.rewards.map((r) => ({ card: st.name, at: r.at, title: r.title, icon: r.icon ?? defaultPrizeIcon(r.kind) })));

  return (
    <View style={{ flex: 1 }}>
      <Screen bare style={{ paddingBottom: 130 + insets.bottom }}>
        <View style={{ marginHorizontal: -18, paddingHorizontal: 18, paddingTop: 20, paddingBottom: 70, backgroundColor: m.color, overflow: "hidden", borderBottomLeftRadius: 36, borderBottomRightRadius: 36 }}>
          <Dots />
          <PageBar title={m.name} back="/(customer)" dark />
          <View style={{ alignItems: "center", marginTop: 4 }}>
            <Item i={0}>
              <Bob>
                <View style={{ width: 84, height: 84, borderRadius: 28, backgroundColor: "rgba(255,255,255,.16)", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                  <Logo text={m.logo_text} name={m.name} size={40} />
                </View>
              </Bob>
            </Item>
            <Item i={1}><T display w={700} size={30} lh={1.25} color="#fff" align="center" style={{ marginTop: 12, marginBottom: 4 }}>{m.name}</T></Item>
            <Item i={2}><T color="rgba(255,255,255,0.7)" align="center">{m.category}{m.address ? ` · ${m.address}` : ""}</T></Item>
          </View>
        </View>

        <Animated.View entering={cardIn} style={{ marginTop: -36, zIndex: 2 }}>
          <LoyaltyCard name={m.name} color={c.forest950} logoText={m.logo_text} stamps={start} stampsRequired={required} rewardText={m.reward_text} rewardsCount={0} subtitle="هكذا تبدأ بطاقتك" look={look} />
        </Animated.View>

        {m.signup_bonus > 0 && (
          <Animated.View entering={popIn} style={{ marginTop: 14, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: c.goldSoft, borderRadius: 18, padding: 14 }}>
            <Swing><T size={30} lh={1.3}>🎁</T></Swing>
            <View style={{ flex: 1 }}>
              <T w={700}>هدية انضمام</T>
              <T size={13} tone="ink2">تبدأ بـ{m.signup_bonus === 1 ? " ختم مجاني" : ` ${m.signup_bonus} أختام مجانية`} أول ما تنضم.</T>
            </View>
          </Animated.View>
        )}

        {prizes.length > 0 && (
          <>
            <T display w={700} size={19} lh={1.3} style={{ marginTop: 26, marginBottom: 12 }}>الجوائز{cards > 1 ? ` · ${cards} بطاقات متتالية` : ""}</T>
            <Card style={{ gap: 8 }}>
              {prizes.map((p, i) => (
                <Item key={i} i={i} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 14, backgroundColor: c.amberBg, alignItems: "center", justifyContent: "center" }}>
                    <PrizeIcon icon={p.icon} size={18} color={c.amber} />
                  </View>
                  <T style={{ flex: 1 }}>{p.title}</T>
                  <T size={13} tone="ink2">{cards > 1 ? `${p.card} · ` : ""}الختم {p.at}</T>
                </Item>
              ))}
            </Card>
          </>
        )}

        <T display w={700} size={19} lh={1.3} style={{ marginTop: 26, marginBottom: 12 }}>كيف تجمع الأختام</T>
        <Card style={{ gap: 6 }}>
          {([
            [<QrIcon key="1" size={22} color={c.brandText} />, "اعرض بطاقتك عند الدفع", "الكاشير يمسح الرمز من موبايلك، أو تقول له رقمك."],
            [<StampIcon key="2" size={22} color={c.brandText} />, "ختم بكل زيارة", `تحتاج ${required} أختام حتى تكمل البطاقة.`],
            [<GiftIcon key="3" size={22} color={c.brandText} />, "استلم المكافأة", `${m.reward_text} عليك بالزيارة الجاية.`],
          ] as const).map(([ic, t, dd], i) => (
            <Item key={i} i={i} style={{ flexDirection: "row", gap: 14, alignItems: "center", paddingVertical: 10 }}>
              <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: c.brandTint, alignItems: "center", justifyContent: "center" }}>{ic}</View>
              <View style={{ flex: 1 }}>
                <T w={700}>{t}</T>
                <T size={13} tone="ink2">{dd}</T>
              </View>
            </Item>
          ))}
        </Card>
      </Screen>

      {/* زر الانضمام ثابت بالأسفل */}
      <Animated.View entering={barIn} style={{
        position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 30, paddingTop: 14, paddingHorizontal: 18, paddingBottom: 16 + insets.bottom,
        backgroundImage: `linear-gradient(to top, ${c.cream} 70%, transparent)`,
      } as ViewStyle}>
        <JoinButton slug={m.slug} name={m.name} loggedIn={loggedIn} label={loggedIn ? "انضم واحصل على البطاقة" : "سجّل برقم هاتفك وانضم"} />
      </Animated.View>
    </View>
  );
}

function JoinButton({ slug, loggedIn, label, name }: { slug: string; loggedIn: boolean; label: string; name: string }) {
  const toast = useToast();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  async function join() {
    if (!loggedIn) return router.push({ pathname: "/login", params: { next: `/m/${slug}` } });
    setState("busy");
    const r = await api<{ membershipId: string; isNew: boolean }>("/api/join", { slug });
    if (!r.ok) {
      setState("idle");
      return toast(r.error, "error");
    }
    setState("done");
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    toast(r.data.isNew ? `انضميت لـ${name}! البطاقة صارت بمحفظتك` : "البطاقة موجودة بمحفظتك");
    setTimeout(() => router.replace({ pathname: "/card/[id]", params: { id: r.data.membershipId } }), 300);
  }
  return (
    <Btn disabled={state !== "idle"} onPress={join}>
      {state === "busy" ? <Spinner /> : state === "done" ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><CheckIcon size={20} /><T w={700}>تم!</T></View>
      ) : label}
    </Btn>
  );
}

function Bob({ children }: { children: React.ReactNode }) {
  const y = useSharedValue(0), r = useSharedValue(0);
  useEffect(() => {
    y.value = withRepeat(withSequence(withTiming(-6, { duration: 2000 }), withTiming(0, { duration: 2000 })), -1);
    r.value = withRepeat(withSequence(withTiming(-3, { duration: 1333 }), withTiming(3, { duration: 1333 }), withTiming(0, { duration: 1334 })), -1);
  }, [y, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

function Swing({ children }: { children: React.ReactNode }) {
  const r = useSharedValue(0);
  useEffect(() => {
    const q = 800 / 3;
    r.value = withRepeat(withSequence(withTiming(-12, { duration: q }), withTiming(10, { duration: q }), withTiming(0, { duration: q }), withTiming(0, { duration: 2000 })), -1);
  }, [r]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

const cardIn = () => {
  "worklet";
  const sp = { stiffness: 200, damping: 20 };
  return {
    initialValues: { opacity: 0, transform: [{ translateY: 40 }, { rotate: "-2deg" }] },
    animations: { opacity: withDelay(250, withTiming(1, { duration: 300 })), transform: [{ translateY: withDelay(250, withSpring(0, sp)) }, { rotate: withDelay(250, withSpring("0deg", sp)) }] },
  };
};
const popIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ scale: 0.9 }] }, animations: { opacity: withDelay(450, withTiming(1, { duration: 250 })), transform: [{ scale: withDelay(450, withSpring(1)) }] } };
};
const barIn = () => {
  "worklet";
  return { initialValues: { transform: [{ translateY: 100 }] }, animations: { transform: [{ translateY: withDelay(500, withSpring(0, { stiffness: 300, damping: 28 })) }] } };
};
