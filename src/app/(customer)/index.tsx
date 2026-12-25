/** الرئيسية للزبون: تحية، عرض، أرقامه، ومحفظة البطاقات (نفس HomeView بالموقع) */
import { router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, RefreshControl, View, type ViewStyle } from "react-native";
import Animated, { LinearTransition, useReducedMotion } from "react-native-reanimated";
import { GiftArt, SkyHeader } from "@/components/Art";
import { ArrowIcon, QrIcon, WalletIcon } from "@/components/Icons";
import { AumiMark } from "@/components/aumi/Mark";
import { Logo } from "@/components/Logo";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { Nudge, Promo, Shine } from "@/components/rows";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { T } from "@/components/T";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Item, Press, Screen, Skel, useToast } from "@/components/ui";
import { VEIL } from "@/components/CardFlight";
import { WalletPocket } from "@/components/WalletPocket";
import { api } from "@/lib/api";
import { prefetchCard } from "@/lib/card-data";
import { flight, measure, useFlight } from "@/lib/flight";
import { setToken } from "@/lib/session";
import type { Note, WalletCard } from "@/lib/types";
import { wallet, walletNote } from "@/lib/wallet-store";
import { useTheme } from "@/theme/theme";
import { DUR, EASE, enter } from "@/theme/motion";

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
  const insets = useSafeAreaInsets();
  // طول كل بطاقة (يختلف حسب الشكل) حتى الرصة تبين رأس كل بطاقة بالضبط
  const [heights, setHeights] = useState<Record<string, number>>({});
  const seen = useRef<Set<string>>(new Set());
  /** مكان كل بطاقة: منه تطير البطاقة لصفحتها وله ترجع */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const slots = useRef<Record<string, any>>({});
  const reduced = useReducedMotion();
  const fly = useFlight();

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
    // البطاقة راجعة لمكانها: نعطيها المكان الحقيقي بعد ما الشاشة بينت
    const f = flight.get();
    if (f?.phase === "close") requestAnimationFrame(async () => { const r = await measure(slots.current[f.id]); if (r) flight.land(f.id, { ...r, h: f.to?.h ?? r.h }); });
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
  const useStack = stacked && cards.length > 1;
  const lastH = heights[cards[cards.length - 1]?.id] ?? CARD_H;

  async function open(id: string) {
    if (flight.get()) return; // ضغطتين ورا بعض كانت تفتح الصفحة مرتين
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const go = () => router.push({ pathname: "/card/[id]", params: { id } });
    const i = cards.findIndex((x) => x.id === id);
    prefetchCard(id);
    const from = reduced ? null : await measure(slots.current[id]);
    if (!from) return go();
    // بالرصة يبين من البطاقة رأسها بس، فالرحلة تبدي من الجزء اللي يبين
    const peek = useStack;
    flight.open(cards[i], peek ? { ...from, h: i === cards.length - 1 ? PEEK - LIP / 2 : PEEK } : from, peek);
    setTimeout(go, VEIL);
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen refresh={<RefreshControl refreshing={refreshing} tintColor={c.ink3} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
        <SkyHeader height={230} top={insets.top} />
        {/* الشريط العلوي: تحية + الحساب */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingTop: 18, paddingBottom: 12 }}>
          <Press onPress={() => router.navigate("/profile")} scale={0.97} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Animated.View style={[enter.scale(), {
              width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.forest800,
              boxShadow: `0px 0px 0px 3px ${c.paper}, 0px 0px 0px 4px ${c.line}`,
            } as ViewStyle]}>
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
        <Animated.View style={enter.up(1)}>
          {ready > 0 ? (
            <Strip gift onPress={() => router.navigate("/rewards")} art={<Nudge><GiftArt size={46} ribbon="#f29a7c" /></Nudge>}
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
          {/* الفتح من الجيب نفسه، وهنا بس الإرجاع */}
          {cards.length > 1 && !useStack && (
            <Animated.View style={enter.fade(120)}>
              <Press onPress={() => setStacked(true)} scale={0.9} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <WalletIcon size={18} color={c.brandText} />
                <T size={13} w={600} color={c.brandText}>رجّعها للمحفظة</T>
              </Press>
            </Animated.View>
          )}
        </View>

        {cards.length === 0 ? (
          <View style={{ backgroundColor: c.paper, borderRadius: 24, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.lineSoft}`, paddingVertical: 30, paddingHorizontal: 16, alignItems: "center", gap: 12 } as ViewStyle}>
            <Item i={0}><Nudge><AumiMark size={74} /></Nudge></Item>
            <Item i={1}><T display size={19} align="center">محفظتك فارغة</T></Item>
            <Item i={2}><T tone="ink2" align="center">امسح رمز المحل، أو قول للموظف رقم هاتفك.</T></Item>
          </View>
        ) : (
          <View style={{ zIndex: 0, paddingBottom: useStack ? BELOW : 0 }}>
            {cards.length > 1 && <WalletPocket on={useStack} top={cards.length * PEEK - LIP} height={Math.max(140, lastH - PEEK + BELOW + LIP)} onOpen={() => setStacked(false)} />}
            {cards.map((x, i) => (
              <Slot
                key={x.id} i={i} stacked={useStack}
                prevH={i > 0 ? heights[cards[i - 1].id] : undefined}
                refEl={(el) => { slots.current[x.id] = el; }}
                flying={fly?.id === x.id}
                onHeight={(h) => h > 0 && setHeights((m) => (Math.abs((m[x.id] ?? 0) - h) < 1 ? m : { ...m, [x.id]: h }))}
              >
                <Press onPress={() => open(x.id)} scale={0.98} accessibilityLabel={`بطاقة ${x.merchant.name}`}>
                  <LoyaltyCard
                    name={x.merchant.name} color={x.merchant.color} logoText={x.merchant.logoText}
                    stamps={x.stamps} stampsRequired={x.stampsRequired} rewardText={x.rewardText} rewardsCount={x.rewards}
                    subtitle={walletNote(x, useStack)} look={x.look}
                  />
                </Press>
              </Slot>
            ))}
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
/** كم تطلع حافة الجيب على آخر بطاقة، حتى ما تبين رؤوس الأختام من النزلة */
const LIP = 11;
/** كم ينزل الجيب تحت آخر بطاقة */
const BELOW = 16;
/** طول البطاقة قبل ما تنقاس (البطاقة العادية بعرض الآيفون) */
const CARD_H = 228;

/**
 * مكان البطاقة بالمحفظة. وهي طايرة لصفحتها (CardFlight) يبقى مكانها فارغ، والرص والفرش يمشي وحدة ورا الثانية.
 * ماكو rotateX: بالآيفون zIndex ينحسب كعمق، فأي ميلان كان يخلي البطاقات تقطع بعضها.
 */
function Slot({ children, i, stacked, flying, prevH, onHeight, refEl }: {
  children: React.ReactNode; i: number; stacked: boolean; flying: boolean; prevH?: number; onHeight: (h: number) => void; refEl: (el: unknown) => void;
}) {
  const overlap = (prevH ?? CARD_H) - PEEK;
  return (
    <Animated.View
      layout={LinearTransition.duration(DUR.move).easing(EASE.move)}
      // الترتيب ثابت: كل بطاقة فوق اللي قبلها
      style={{ zIndex: i, marginTop: i === 0 ? 0 : stacked ? -overlap : 12 }}
    >
      {/* الدخول بعنصر لحاله: بالمتصفح حركة المكان وحركة الدخول تستعمل نفس الخاصية */}
      <Animated.View style={enter.up(i, 90)}>
      <View ref={refEl} collapsable={false} style={{ opacity: flying ? 0 : 1 }} onLayout={(e) => onHeight(e.nativeEvent.layout.height)}>
        {children}
      </View>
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



