/** الرئيسية للزبون: تحية، عرض، أرقامه، ومحفظة البطاقات (نفس HomeView بالموقع) */
import { router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, RefreshControl, View, type ViewStyle } from "react-native";
import Animated, { Easing, FadeOut, LinearTransition, useAnimatedStyle, withDelay, withSpring, withTiming, ZoomIn } from "react-native-reanimated";
import { GiftArt, SkyHeader } from "@/components/Art";
import { ArrowIcon, GridIcon, LayersIcon, QrIcon } from "@/components/Icons";
import { AumiMark } from "@/components/aumi/Mark";
import { Logo } from "@/components/Logo";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { Promo, Shine, Wobble } from "@/components/rows";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { T } from "@/components/T";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Item, Press, Screen, Skel, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { setToken } from "@/lib/session";
import type { Note, WalletCard } from "@/lib/types";
import { wallet } from "@/lib/wallet-store";
import { useTheme } from "@/theme/theme";

type Home = { me: { name: string | null }; cards: WalletCard[]; notes: Note[]; stats: { visits: number; visits_30: number; rewards: number; redeemed: number } };

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "سهرانين؟";
  if (h < 12) return "صباح الخير";
  if (h < 17) return "نهارك سعيد";
  return "مساء الخير";
}

export default function HomeScreen() {
  const { c } = useTheme();
  const toast = useToast();
  const [data, setData] = useState<Home | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [stacked, setStacked] = useState(true);
  const [opening, setOpening] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  // طول كل بطاقة (يختلف حسب الشكل) حتى الرصة تبين رأس كل بطاقة بالضبط
  const [heights, setHeights] = useState<Record<string, number>>({});
  const seen = useRef<Set<string>>(new Set());
  // آخر بطاقة انفتحت: حتى البطاقات ترجع وحدة ورا الثانية من عندها لما تطلع من صفحة البطاقة
  const lastOpened = useRef<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<Home>("/api/app/home");
    if (r.ok) {
      setData(r.data);
      wallet.set({ cards: r.data.cards, notif: r.data.notes.filter((n) => !n.read).length + r.data.cards.reduce((n, x) => n + x.rewards, 0) });
      seen.current = new Set(r.data.notes.map((n) => n.id));
    } else if (r.status === 401) {
      wallet.clear();
    await setToken("customer", null);
      router.replace("/welcome");
    }
  }, []);

  useFocusEffect(useCallback(() => {
    setOpening(null);
    load();
  }, [load]));

  // إشعارات جديدة توصل والتطبيق مفتوح: نسأل كل ١٥ ثانية بس إذا التطبيق بالواجهة
  useEffect(() => {
    const t = setInterval(async () => {
      if (AppState.currentState !== "active") return;
      const r = await api<{ notes: Note[] }>("/api/notifications");
      if (!r.ok) return;
      const fresh = r.data.notes.filter((n) => !seen.current.has(n.id));
      if (fresh.length) {
        toast(fresh[0].title, "info");
        load();
      }
    }, 15000);
    return () => clearInterval(t);
  }, [load, toast]);

  if (!data) return <HomeSkeleton />;
  const { me, cards } = data;
  const name = me.name;
  const ready = cards.reduce((n, x) => n + x.rewards, 0);
  const nearest = [...cards].filter((x) => x.rewards === 0).sort((a, b) => a.stampsRequired - a.stamps - (b.stampsRequired - b.stamps))[0];
  const useStack = stacked && cards.length > 2;

  function open(id: string) {
    if (opening) return; // ضغطتين ورا بعض كانت تفتح الصفحة مرتين
    lastOpened.current = id;
    setOpening(id);
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => router.push({ pathname: "/card/[id]", params: { id } }), 300);
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen refresh={<RefreshControl refreshing={refreshing} tintColor={c.ink3} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
        <SkyHeader height={230} top={insets.top} />
        {/* الشريط العلوي: تحية + الحساب */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingTop: 18, paddingBottom: 12 }}>
          <Press onPress={() => router.navigate("/profile")} scale={0.97} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Animated.View entering={ZoomIn.springify().stiffness(500).damping(20).delay(100)} style={{
              width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.forest800,
              boxShadow: `0px 0px 0px 3px ${c.paper}, 0px 0px 0px 4px ${c.line}`,
            } as ViewStyle}>
              <T size={17} w={700} color="#fff" lh={1.2}>{(name || "م").slice(0, 1)}</T>
            </Animated.View>
            <View>
              <T size={13} tone="ink2" lh={25.6 / 13}>{greeting()}،</T>
              <T display size={22} lh={1.2}>{name || "صديقنا"}</T>
            </View>
          </Press>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <ThemeToggle />
          </View>
        </View>

        {/* شريط رفيع: هدية تنتظر، أو أقرب مكافأة. البطاقات هي الأساس */}
        <Animated.View entering={rise(80)}>
          {ready > 0 ? (
            <Strip gift onPress={() => router.navigate("/rewards")} art={<Wobble><GiftArt size={46} ribbon="#f29a7c" /></Wobble>}
              title={ready === 1 ? "عندك هدية جاهزة" : `عندك ${ready} هدايا جاهزة`} text="تنتظرك تستلمها" />
          ) : nearest ? (
            <Strip onPress={() => open(nearest.id)} art={
              // الشعار المرفوع صورة بعرض 100%؛ بدون حجم ثابت كان يطلع فارغ
              <View style={{ width: 44, height: 44, borderRadius: 14, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: nearest.merchant.color }}>
                <Logo text={nearest.merchant.logoText} name={nearest.merchant.name} size={20} />
              </View>
            } title={`باقيلك ${left(nearest) === 1 ? "ختم واحد" : `${left(nearest)} أختام`} على ${nearest.rewardText}`} text={`من ${nearest.merchant.name}`} />
          ) : (
            <Promo shine deco={<QrIcon size={52} color={c.gold2} />}>
              <T size={13} w={600} color={c.gold2}>شلون تبدي؟</T>
              <T display size={22} lh={1.35} color="#fff">امسح رمز المحل بكاميرا موبايلك</T>
              <T size={13} color="rgba(255,255,255,0.8)">أو قول للموظف رقم هاتفك، وبطاقتك تطلع هنا</T>
            </Promo>
          )}
        </Animated.View>

        {/* المحفظة */}
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 20, marginBottom: 12, minHeight: 26 }}>
          <T display size={19} lh={1.3}>
            بطاقاتي {cards.length > 0 && <T size={13} w={500} tone="ink2">({cards.length})</T>}
          </T>
          {cards.length > 2 && (
            <Press onPress={() => setStacked(!stacked)} scale={0.9} accessibilityLabel={useStack ? "فرش البطاقات" : "رص البطاقات"} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Animated.View key={String(useStack)} entering={spinIn} exiting={FadeOut.duration(120)}>
                {useStack ? <GridIcon size={18} color={c.brandText} /> : <LayersIcon size={18} color={c.brandText} />}
              </Animated.View>
              <T size={13} w={600} color={c.brandText}>{useStack ? "فرش" : "رص"}</T>
            </Press>
          )}
        </View>

        {cards.length === 0 ? (
          <View style={{ backgroundColor: c.paper, borderRadius: 24, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.lineSoft}`, paddingVertical: 30, paddingHorizontal: 16, alignItems: "center", gap: 12 } as ViewStyle}>
            <Item i={0}><Wobble><AumiMark size={74} /></Wobble></Item>
            <Item i={1}><T display size={19} align="center">محفظتك فارغة</T></Item>
            <Item i={2}><T tone="ink2" align="center">امسح رمز المحل، أو قول للموظف رقم هاتفك.</T></Item>
          </View>
        ) : (
          <View>
            {/* margin-top: 8 بالموقع ينطوي ويا هامش العنوان (12) */}
            {cards.map((x, i) => {
              const from = cards.findIndex((y) => y.id === (opening ?? lastOpened.current));
              return (
              <Slot
                key={x.id} i={i} stacked={useStack}
                prevH={i > 0 ? heights[cards[i - 1].id] : undefined}
                state={!opening ? "idle" : opening === x.id ? "open" : from < i ? "below" : "above"}
                dist={from < 0 ? 0 : Math.abs(i - from)}
                onHeight={(h) => setHeights((m) => (Math.abs((m[x.id] ?? 0) - h) < 1 ? m : { ...m, [x.id]: h }))}
              >
                <Press onPress={() => open(x.id)} scale={0.98} accessibilityLabel={`بطاقة ${x.merchant.name}`}>
                  <LoyaltyCard
                    name={x.merchant.name} color={x.merchant.color} logoText={x.merchant.logoText}
                    stamps={x.stamps} stampsRequired={x.stampsRequired} rewardText={x.rewardText} rewardsCount={x.rewards}
                    subtitle={x.offer ? "عندك عرض خاص" : undefined} look={x.look}
                  />
                </Press>
              </Slot>
              );
            })}
          </View>
        )}
      </Screen>

    </View>
  );
}

const left = (x: WalletCard) => x.stampsRequired - x.stamps;

/** شريط رفيع فوق البطاقات: رسمة، سطرين، وسهم */
function Strip({ gift, art, title, text, onPress }: { gift?: boolean; art: React.ReactNode; title: string; text: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press onPress={onPress} scale={0.98} style={{
      flexDirection: "row", alignItems: "center", gap: 12, minHeight: 72, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 22, overflow: "hidden",
      backgroundImage: gift ? c.gift : c.hero, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.dockStroke}`,
    } as ViewStyle}>
      {gift && <Shine />}
      {art}
      <View style={{ flex: 1 }}>
        <T size={16} w={700} lh={1.45} color="#fff" numberOfLines={1}>{title}</T>
        <T size={13} lh={1.5} color="rgba(255,255,255,0.82)" numberOfLines={1}>{text}</T>
      </View>
      <ArrowIcon size={20} color="#fff" />
    </Press>
  );
}

/** كم يبين من كل بطاقة بالرصة: الشعار والاسم والسطر اللي تحته بس، بدون الأختام وخط التذكرة وثقوبها */
const PEEK = 78;
/** طول البطاقة قبل ما تنقاس (البطاقة العادية بعرض الآيفون) */
const CARD_H = 228;

/** نابض بدون ارتداد: يوقف بمكانه بنعومة بدون ما يهتز */
const CALM = { stiffness: 260, damping: 30, mass: 1 };
/** الطلعة: تبدي هادئة وتسرع (البطاقة تطلع من الشاشة) */
const EXIT = { duration: 240, easing: Easing.bezier(0.4, 0, 1, 1) };

/**
 * مكان البطاقة بالمحفظة. الحركات كلها مسطحة وبنوابض بدون ارتداد:
 * - الدخول: وحدة ورا الثانية من تحت.
 * - الرص والفرش: البطاقات تمشي بتتابع بسيط (٢٨ms بين كل وحدة).
 * - الفتح: البطاقة ترتفع شوية، واللي بعدها تنزل وتختفي بالتتابع، واللي قبلها تختفي بمكانها.
 * - الرجوع: ترجع من عند البطاقة المفتوحة للأبعد.
 *
 * ليش طبقتين: الدخول والفتح كانوا على نفس العنصر ويتعاركون على transform.
 * وماكو rotateX: بالآيفون zIndex ينحسب كعمق، فأي ميلان كان يخلي البطاقات تقطع بعضها.
 */
function Slot({ children, i, stacked, state, dist, prevH, onHeight }: {
  children: React.ReactNode; i: number; stacked: boolean; state: "idle" | "open" | "above" | "below"; dist: number;
  prevH?: number; onHeight: (h: number) => void;
}) {
  const st = useAnimatedStyle(() => {
    if (state === "open") {
      return { opacity: withTiming(1, { duration: 120 }), transform: [{ translateY: withSpring(-8, CALM) }, { scale: withSpring(1.02, CALM) }] };
    }
    if (state === "below" || state === "above") {
      const d = (dist - 1) * 35;
      return {
        // الشفافية أسرع من الحركة حتى ما تتراكب البطاقات نص شفافة
        opacity: withDelay(d, withTiming(0, { duration: 150 })),
        transform: [
          { translateY: withDelay(d, withTiming(state === "below" ? 180 : -12, EXIT)) },
          { scale: withDelay(d, withTiming(0.96, EXIT)) },
        ],
      };
    }
    const d = Math.max(0, dist - 1) * 45;
    return {
      opacity: withDelay(d, withTiming(1, { duration: 220 })),
      transform: [{ translateY: withDelay(d, withSpring(0, CALM)) }, { scale: withDelay(d, withSpring(1, CALM)) }],
    };
  }, [state, dist]);
  const overlap = (prevH ?? CARD_H) - PEEK;
  return (
    <Animated.View
      layout={LinearTransition.springify().stiffness(CALM.stiffness).damping(CALM.damping).delay(i * 28)}
      entering={cardIn(i)}
      // الترتيب ثابت: كل بطاقة فوق اللي قبلها، وما يتغير وقت الفتح (كان يقفز فوق البطاقة اللي بعدها)
      style={{ zIndex: i, marginTop: i === 0 ? 0 : stacked ? -overlap : 12 }}
    >
      <Animated.View
        style={st}
        pointerEvents={state === "idle" ? "auto" : "none"}
        onLayout={(e) => onHeight(e.nativeEvent.layout.height)}
        accessibilityElementsHidden={state === "above" || state === "below"}
      >
        {children}
      </Animated.View>
    </Animated.View>
  );
}

function HomeSkeleton() {
  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 18, paddingBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Skel w={44} h={44} r={22} />
          <View style={{ gap: 6 }}><Skel w={70} h={12} /><Skel w={120} h={18} /></View>
        </View>
        <Skel w={44} h={44} r={22} />
      </View>
      <Skel h={72} r={22} />
      <Skel h={22} w={110} style={{ marginTop: 26, marginBottom: 12 }} />
      <View style={{ gap: 12 }}>
        <Skel h={170} r={26} />
        <Skel h={170} r={26} style={{ opacity: 0.7 }} />
      </View>
    </Screen>
  );
}

/* ---------- حركات الدخول ---------- */
const rise = (delay: number, dy = 20) => () => {
  "worklet";
  return {
    initialValues: { opacity: 0, transform: [{ translateY: dy }] },
    animations: {
      opacity: withDelay(delay, withTiming(1, { duration: 350 })),
      transform: [{ translateY: withDelay(delay, withSpring(0, { stiffness: 260, damping: 26 })) }],
    },
  };
};

/** دخول البطاقة: تطلع من تحت وتكبر شوية، وحدة ورا الثانية. مسطحة (بدون rotateX) حتى ما تتقاطع ويا البطاقات بالآيفون */
const cardIn = (i: number) => () => {
  "worklet";
  const d = 120 + i * 70;
  return {
    initialValues: { opacity: 0, transform: [{ translateY: 28 }, { scale: 0.97 }] },
    animations: {
      opacity: withDelay(d, withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) })),
      transform: [{ translateY: withDelay(d, withSpring(0, CALM)) }, { scale: withDelay(d, withSpring(1, CALM)) }],
    },
  };
};

const spinIn = () => {
  "worklet";
  return {
    initialValues: { opacity: 0, transform: [{ rotate: "-90deg" }] },
    animations: { opacity: withTiming(1, { duration: 160 }), transform: [{ rotate: withTiming("0deg", { duration: 200 }) }] },
  };
};
