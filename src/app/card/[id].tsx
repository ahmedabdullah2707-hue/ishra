/**
 * بطاقة الزبون (نفس CardView بالموقع): وجه للأختام وظهر لرمز QR ينقلب،
 * متابعة حية للختم من الكاشير (ينطبع الختم وحدة ورا الثانية، والهدية بالذهبي)، احتفال بالمكافأة، والسجل.
 */
import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn, FadeOut, interpolate, LinearTransition, runOnJS, useAnimatedProps, useAnimatedStyle, useSharedValue,
  withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Line, SvgXml, Text as SvgText } from "react-native-svg";
import { Image } from "expo-image";
import { Confetti } from "@/components/Confetti";
import { ArrowIcon, ClockIcon, GiftIcon, QrIcon, SparkleIcon, StampIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { PrizeIcon, defaultPrizeIcon } from "@/components/PrizeIcon";
import { Dots } from "@/components/Hero";
import { MRow, RowTitle, Shine, Thumb } from "@/components/rows";
import { StampGlyph } from "@/components/StampGlyph";
import { T } from "@/components/T";
import { Btn, Card, Item, PageBar, Screen, Segmented, Sheet, Skel, Tag } from "@/components/ui";
import { api, fmtDate, timeAgo } from "@/lib/api";
import { lookFor, toAr } from "@/lib/card-design";
import type { Summary } from "@/lib/types";
import { splitBg } from "@/components/LoyaltyCard";
import { useTheme } from "@/theme/theme";

type HistoryRow = { id: string; kind: string; created_at: string; amount: number; voided: boolean };
const KIND: Record<string, [string, string]> = {
  signup_bonus: ["هدية الانضمام", "🎉"],
  campaign_bonus: ["هدية عرض العودة", "✨"],
  stamp: ["ختم جديد", "☕"],
  redeem: ["استلام مكافأة", "🎁"],
};

const buzz = (n = 1) => {
  if (Platform.OS === "web") return;
  for (let k = 0; k < n; k++) setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), k * 380);
};

export default function CardScreen() {
  const { id, qr: q } = useLocalSearchParams<{ id: string; qr?: string }>();
  const [data, setData] = useState<{ summary: Summary; history: HistoryRow[] } | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    api<{ summary: Summary; history: HistoryRow[] }>(`/api/app/card/${id}`).then((r) => (r.ok ? setData(r.data) : setMissing(true)));
  }, [id]);
  if (missing) {
    return (
      <Screen bare sticky>
        <PageBar back="/(customer)" alwaysTitle title="" />
        <Card style={{ marginTop: 20, alignItems: "center" }}><T tone="ink2" align="center">البطاقة غير موجودة.</T></Card>
      </Screen>
    );
  }
  if (!data) {
    return (
      <Screen bare sticky>
        <PageBar back="/(customer)" />
        <Skel h={430} r={30} style={{ marginTop: 6 }} />
        <Skel h={52} r={16} style={{ marginTop: 24 }} />
      </Screen>
    );
  }
  return <CardView initial={data.summary} history={data.history} autoQr={q === "1"} />;
}

function CardView({ initial, history, autoQr }: { initial: Summary; history: HistoryRow[]; autoQr: boolean }) {
  const { c, mode } = useTheme();
  const [s, setS] = useState(initial);
  const [flipped, setFlipped] = useState(autoQr);
  const [qr, setQr] = useState<{ svg: string; exp: number } | null>(null);
  const [now, setNow] = useState(() => Date.now() / 1000);
  const [qrError, setQrError] = useState<string | null>(null);
  const [slam, setSlam] = useState(0);
  const [fresh, setFresh] = useState<{ from: number; to: number; gifts: number } | null>(null);
  const [giftNote, setGiftNote] = useState(0);
  const [gold, setGold] = useState(false);
  const [won, setWon] = useState<{ title: string; newCard: string | null } | null>(null);
  const [tab, setTab] = useState<"info" | "log">("info");
  const [party, setParty] = useState(0);
  const prev = useRef({ stamps: initial.stamps, rewards: initial.rewards.length, cards: initial.cardsDone, bonus: initial.offer?.bonus ?? 0 });
  const flippedRef = useRef(flipped);
  flippedRef.current = flipped;

  const loadQr = useCallback(async () => {
    const r = await api<{ svg: string; exp: number }>(`/api/cards/${initial.id}/qr`);
    if (r.ok) {
      setQr(r.data);
      setQrError(null);
    } else setQrError(r.error);
  }, [initial.id]);

  // الرمز يتجدد كل ٤٥ ثانية ما دام ظاهر، وأول ما يرجع التطبيق للواجهة
  useEffect(() => {
    if (!flipped) return;
    loadQr();
    const t = setInterval(loadQr, 45_000);
    const sub = AppState.addEventListener("change", (st) => st === "active" && loadQr());
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [flipped, loadQr]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() / 1000), 250);
    return () => clearInterval(t);
  }, []);

  // متابعة البطاقة: أول ما يختم الكاشير، البطاقة تنقلب وينطبع الختم
  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (stop) return;
      if (AppState.currentState === "active") {
        const r = await api<Summary>(`/api/cards/${initial.id}`);
        if (r.ok && !stop) {
          const n = r.data;
          const p = prev.current;
          const newCard = n.cardsDone > p.cards;
          const gifts = p.bonus > 0 && !n.offer && (n.stamps !== p.stamps || newCard) ? p.bonus : 0;
          if (gifts > 0) setTimeout(() => setGiftNote(gifts), 700);
          if (n.rewards.length > p.rewards || newCard) {
            setFresh(null);
            setFlipped(false);
            setSlam((x) => x + 1);
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            const prize = n.rewards.length > p.rewards ? n.rewards[n.rewards.length - 1]?.text ?? n.rewardText : null;
            setTimeout(() => {
              setParty((x) => x + 1);
              setWon({ title: prize ?? "", newCard: newCard && n.stage && n.stageCount > 1 ? n.stage.name : newCard ? "بطاقة جديدة" : null });
            }, 500);
          } else if (n.stamps > p.stamps) {
            setFlipped(false);
            setSlam((x) => x + 1);
            const count = n.stamps - p.stamps;
            setFresh({ from: p.stamps, to: n.stamps, gifts: Math.min(gifts, Math.max(0, count - 1)) });
            setGold(true);
            setTimeout(() => buzz(count), 550);
            setTimeout(() => setGold(false), (0.6 + count * 0.38) * 1000 + 4000);
          }
          if (n.stamps !== p.stamps || n.rewards.length !== p.rewards || newCard) loadQr();
          prev.current = { stamps: n.stamps, rewards: n.rewards.length, cards: n.cardsDone, bonus: n.offer?.bonus ?? 0 };
          setS(n);
        }
      }
      timer = setTimeout(tick, flippedRef.current ? 1500 : 6000);
    };
    timer = setTimeout(tick, 1500);
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active") {
        clearTimeout(timer);
        tick();
      }
    });
    return () => {
      stop = true;
      clearTimeout(timer);
      sub.remove();
    };
  }, [initial.id, loadQr]);

  const left = qr ? Math.max(0, qr.exp - now) : 0;
  const remaining = Math.max(0, s.stampsRequired - s.stamps);
  const look = lookFor(s.stage, s.merchant.color, s.stageCount);
  const ms = look.milestones.length ? look.milestones : [{ at: s.stampsRequired, title: s.rewardText, kind: "free_item" as const }];
  const prizes = new Map(ms.map((m) => [m.at, m.title]));
  const prizeIcons = new Map(ms.map((m) => [m.at, ("icon" in m && m.icon) || defaultPrizeIcon(m.kind)]));
  const light = !look.image && look.ink !== "#fff";
  const cols = s.stampsRequired <= 5 ? s.stampsRequired : s.stampsRequired <= 8 ? 4 : 5;
  const stampInk = look.stampInk || s.merchant.color;

  // قلب البطاقة
  const rot = useSharedValue(flipped ? 180 : 0);
  useEffect(() => {
    rot.value = withSpring(flipped ? 180 : 0, { stiffness: 120, damping: 16 });
  }, [flipped, rot]);
  const frontSt = useAnimatedStyle(() => ({ transform: [{ perspective: 1400 }, { rotateY: `${rot.value}deg` }] }));
  const backSt = useAnimatedStyle(() => ({ transform: [{ perspective: 1400 }, { rotateY: `${rot.value - 180}deg` }] }));
  // على الويب backface-visibility ما يكفي ويا perspective بالـ transform، فنخفي الوجه المقلوب بالشفافية
  const frontVis = useAnimatedStyle(() => ({ opacity: Platform.OS === "web" ? (rot.value < 90 ? 1 : 0) : 1 }));
  const backVis = useAnimatedStyle(() => ({ opacity: Platform.OS === "web" ? (rot.value >= 90 ? 1 : 0) : 1 }));
  const [faceH, setFaceH] = useState(0);

  const topBg = look.image ? null : splitBg(look.bg);

  return (
    <View style={{ flex: 1 }}>
      <Screen bare sticky>
        <PageBar title={s.merchant.name} back="/(customer)" />

        {/* البطاقة: وجه للأختام وظهر للرمز */}
        <View style={{ marginTop: 6 }}>
          {giftNote > 0 && <GiftNote n={giftNote} onDone={() => setGiftNote(0)} />}
          <View>
            {/* الوجه */}
            <Animated.View onLayout={(e) => setFaceH(e.nativeEvent.layout.height)} style={[{ backfaceVisibility: "hidden", borderRadius: 30, overflow: "hidden", boxShadow: c.shadow } as ViewStyle, frontSt, frontVis]} pointerEvents={flipped ? "none" : "auto"}>
              <View style={[{ paddingTop: 22, paddingHorizontal: 20, paddingBottom: 26, overflow: "hidden" }, topBg ?? { backgroundColor: s.merchant.color }]}>
                {look.image ? (
                  <View style={{ position: "absolute", inset: 0 } as ViewStyle}>
                    <ImageBg uri={look.image} />
                  </View>
                ) : (
                  <Dots gap={14} opacity={0.08} />
                )}
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12, zIndex: 1 }}>
                  <PopLogo bg={light ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.16)"}>
                    <Logo text={s.merchant.logoText} name={s.merchant.name} size={22} color={look.ink} />
                  </PopLogo>
                  <View style={{ flex: 1 }}>
                    <T display w={700} size={22} lh={1.2} color={look.ink} style={look.image ? shadowTxt : undefined}>{s.merchant.name}</T>
                    <T size={13} color={look.ink} style={[{ opacity: 0.8 }, look.image ? shadowTxt : null]}>
                      {look.stageLabel ?? (s.customerName ? `بطاقة ${s.customerName}` : "بطاقة الولاء")}
                    </T>
                  </View>
                </View>
                <StampGrid
                  cols={cols}
                  boxed={!!look.image}
                  stamps={Array.from({ length: s.stampsRequired }, (_, i) => (
                    <StampDot
                      key={`${i}-${fresh && i >= fresh.from && i < fresh.to ? `n${slam}` : slam > 0 && i === s.stamps - 1 ? `n${slam}` : `s${i < s.stamps}`}`}
                      i={i} on={i < s.stamps} last={prizes.has(i + 1)} prizeIcon={prizeIcons.get(i + 1)}
                      isNew={fresh ? i >= fresh.from && i < fresh.to : slam > 0 && i === s.stamps - 1}
                      order={fresh ? i - fresh.from : 0}
                      bonus={gold && !!fresh && fresh.gifts > 0 && i >= fresh.to - fresh.gifts && i < fresh.to}
                      light={light} dark={mode === "dark"} ink={look.ink} stampInk={stampInk}
                      glyph={(col) => <StampGlyph kind={look.stamp} size={24} color={col} logoText={s.merchant.logoText} name={s.merchant.name} />}
                    />
                  ))}
                />
              </View>
              {/* الخرم والخط المنقط */}
              <View style={{ height: 0, zIndex: 2 }}>
                <View style={{ position: "absolute", top: -14, left: -14, width: 28, height: 28, borderRadius: 14, backgroundColor: c.cream }} />
                <View style={{ position: "absolute", top: -14, right: -14, width: 28, height: 28, borderRadius: 14, backgroundColor: c.cream }} />
              </View>
              <View style={{ backgroundColor: c.paper, boxShadow: `0px 0px 0px 1px ${c.lineSoft}`, paddingTop: 24, paddingHorizontal: 20, paddingBottom: 20 } as ViewStyle}>
                <Dashed color={c.line} />
                <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 12, columnGap: 16 }}>
                  <KV k="الجائزة الجاية" v={s.rewardText} />
                  <KV k="الأختام" v={<><Bump key={s.stamps}>{s.stamps}</Bump> / {s.stampsRequired}</>} />
                  <KV k="الباقي" v={remaining === 0 ? "مكتملة 🎉" : `${remaining} ${remaining === 1 ? "ختم" : "أختام"}`} />
                  <KV k="آخر زيارة" v={timeAgo(s.lastStampAt)} />
                </View>
                <SlideToReveal onDone={() => setFlipped(true)} resetKey={flipped ? 1 : 0} />
              </View>
            </Animated.View>

            {/* الظهر: رمز QR */}
            <Animated.View pointerEvents={flipped ? "auto" : "none"} style={[{
              position: "absolute", left: 0, right: 0, top: 0, height: faceH || undefined, backfaceVisibility: "hidden", borderRadius: 30, overflow: "hidden",
              backgroundColor: c.paper, boxShadow: c.shadow, alignItems: "center", justifyContent: "center",
            } as ViewStyle, backSt, backVis]}>
              <View style={{ padding: 22, width: "100%", alignItems: "center" }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10, alignSelf: "stretch" }}>
                  <T display w={700} size={19}>اعرضه على الكاشير</T>
                  <TimerRing left={left} />
                </View>
                <View accessibilityLabel="رمز QR" style={{ width: "100%", maxWidth: 220, aspectRatio: 1, backgroundColor: "#fff", borderRadius: 18, padding: 8 }}>
                  {qr && left > 0 ? (
                    <Animated.View key={qr.exp} entering={qrIn} exiting={FadeOut} style={{ flex: 1 }}>
                      <SvgXml xml={qr.svg} width="100%" height="100%" />
                    </Animated.View>
                  ) : (
                    <Animated.View entering={FadeIn} style={{ flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: c.skelA }}>
                      {qrError && <Btn kind="secondary" sm onPress={loadQr}>إعادة المحاولة</Btn>}
                    </Animated.View>
                  )}
                </View>
                <T size={13} tone="ink2" align="center" style={{ marginVertical: 12 }}>
                  الرمز يتجدد تلقائياً للحماية. ما عندك نت؟ قول رقمك: <T size={13} tone="ink2" style={{ writingDirection: "ltr" }}>{"⁦" + s.customerPhone + "⁩"}</T>
                </T>
                <Btn kind="secondary" onPress={() => setFlipped(false)} icon={(col) => <ArrowIcon back size={18} color={col} />} style={{ alignSelf: "stretch" }}>رجوع للبطاقة</Btn>
              </View>
            </Animated.View>
          </View>
        </View>

        {/* عرض حملة */}
        {s.offer && (
          <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut} style={{
            marginTop: 16, overflow: "hidden", borderRadius: 24, padding: 20, paddingLeft: 84, gap: 4,
            backgroundImage: c.hero, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.dockStroke}`,
          } as ViewStyle}>
            <Shine />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <SparkleIcon size={16} color={c.gold2} />
              <T size={13} w={700} color={c.gold2}>عرض خاص لك</T>
            </View>
            <T w={600} color="#fff">{s.offer.message}</T>
            <T size={13} color="rgba(255,255,255,0.75)">
              {s.offer.bonus > 0 ? `+${s.offer.bonus} ${s.offer.bonus === 1 ? "ختم هدية" : "أختام هدية"} مع زيارتك · ` : ""}
              لغاية {fmtDate(s.offer.endsAt, true)}
            </T>
          </Animated.View>
        )}

        {/* مكافآت جاهزة */}
        {s.rewards.length > 0 && (
          <Animated.View entering={FadeIn} exiting={FadeOut}>
            <T display w={700} size={19} lh={1.3} style={{ marginTop: 26, marginBottom: 12 }}>مكافآتك الجاهزة</T>
            <View style={{ gap: 10 }}>
              {s.rewards.map((r, i) => (
                <Animated.View key={r.id} layout={LinearTransition} entering={slideIn(i)} exiting={FadeOut}>
                  <MRow>
                    <Swing><Thumb bg={c.goldSoft}><GiftIcon size={30} color={c.gold} /></Thumb></Swing>
                    <View style={{ flex: 1 }}>
                      <RowTitle>{r.text}</RowTitle>
                      <T size={13} tone="ink2">اطلبها من الكاشير · لغاية {fmtDate(r.expiresAt, true)}</T>
                    </View>
                  </MRow>
                </Animated.View>
              ))}
            </View>
          </Animated.View>
        )}

        <View style={{ marginTop: 24 }}>
          <Segmented value={tab} onChange={setTab} options={[["info", "كيف تجمع"], ["log", "السجل"]]} />
        </View>
        {tab === "info" ? (
          <Animated.View key="info" entering={upIn} style={{ marginTop: 12 }}>
            <Card style={{ gap: 6 }}>
              {([
                [<QrIcon key="a" size={22} color={c.brandText} />, "اعرض البطاقة عند الدفع", "اسحب الزر حتى يطلع الرمز، والكاشير يمسحه."],
                [<StampIcon key="b" size={22} color={c.brandText} />, "تاخذ ختم بكل زيارة", `كل ${s.stampsRequired} أختام تطلعلك ${s.rewardText}.`],
                [<GiftIcon key="c" size={22} color={c.brandText} />, "استلم هديتك", "المكافأة تظهر هنا، واطلبها من الكاشير بزيارتك الجاية."],
              ] as const).map(([ic, t, d], i) => (
                <Animated.View key={i} entering={slideIn(i, 20, 60)} style={{ flexDirection: "row", gap: 14, alignItems: "center", paddingVertical: 10 }}>
                  <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: c.brandTint, alignItems: "center", justifyContent: "center" }}>{ic}</View>
                  <View style={{ flex: 1 }}>
                    <T w={700}>{t}</T>
                    <T size={13} tone="ink2">{d}</T>
                  </View>
                </Animated.View>
              ))}
            </Card>
          </Animated.View>
        ) : (
          <Animated.View key="log" entering={upIn} style={{ marginTop: 12 }}>
            {history.length === 0 ? (
              <Card style={{ paddingVertical: 30, paddingHorizontal: 16 }}><T size={13} tone="ink2" align="center">ماكو عمليات بعد.</T></Card>
            ) : (
              <View style={{ gap: 10 }}>
                {history.map((h, i) => (
                  <Item key={h.id} i={i} style={{ opacity: h.voided ? 0.5 : 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: c.paper, borderRadius: 18, padding: 14, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
                      <T size={22} lh={1.3}>{KIND[h.kind]?.[1] ?? "•"}</T>
                      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap" }}>
                        <T style={{ textDecorationLine: h.voided ? "line-through" : "none" }}>
                          {KIND[h.kind]?.[0] ?? h.kind}
                          {h.amount > 1 ? ` (+${h.amount})` : ""}
                        </T>
                        {h.voided && <View style={{ marginStart: 6 }}><Tag kind="void">ملغي</Tag></View>}
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <ClockIcon size={14} color={c.ink2} />
                        <T size={13} tone="ink2">{timeAgo(h.created_at)}</T>
                      </View>
                    </View>
                  </Item>
                ))}
              </View>
            )}
          </Animated.View>
        )}
      </Screen>

      <Sheet open={!!won} onClose={() => setWon(null)}>
        <View style={{ alignItems: "center", gap: 12, paddingBottom: 8 }}>
          <WonGift />
          <T display w={700} size={28} lh={1.25} align="center">مبروك!</T>
          {won?.title ? (
            <T tone="ink2" align="center">حصلت على <T w={700}>{won.title}</T>. اطلبها من الكاشير هسه أو بزيارتك الجاية.</T>
          ) : null}
          {won?.newCard && (
            <Animated.View entering={upIn500} style={{ alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: c.goldSoft, borderRadius: 18, padding: 14 }}>
              <T size={28} lh={1.3}>🃏</T>
              <View style={{ flex: 1 }}>
                <T w={700}>كملت البطاقة!</T>
                <T size={13} tone="ink2">انفتحتلك {won.newCard}{s.cardsDone > 0 ? ` · خلصت ${toAr(s.cardsDone)} ${s.cardsDone === 1 ? "بطاقة" : "بطاقات"} لحد هسه` : ""}</T>
              </View>
            </Animated.View>
          )}
          <Btn kind="accent" onPress={() => setWon(null)} style={{ alignSelf: "stretch" }}>تمام 🎉</Btn>
        </View>
      </Sheet>

      <Confetti fire={party} colors={[s.merchant.color, "#e5b873", "#c9944a", "#fffcf6"]} />
    </View>
  );
}

const shadowTxt = { textShadowColor: "rgba(0,0,0,0.5)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 };

function ImageBg({ uri }: { uri: string }) {
  return <Image source={{ uri }} contentFit="cover" style={{ width: "100%", height: "100%" }} />;
}

function PopLogo({ children, bg }: { children: React.ReactNode; bg: string }) {
  const s = useSharedValue(0), r = useSharedValue(-40);
  useEffect(() => {
    const sp = { stiffness: 400, damping: 16 };
    s.value = withSpring(1, sp);
    r.value = withSpring(0, sp);
  }, [s, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: `${r.value}deg` }] }));
  return (
    <Animated.View style={[{ width: 48, height: 48, borderRadius: 15, backgroundColor: bg, alignItems: "center", justifyContent: "center", overflow: "hidden" }, st]}>
      {children}
    </Animated.View>
  );
}

function StampGrid({ cols, stamps, boxed }: { cols: number; stamps: React.ReactNode[]; boxed: boolean }) {
  const [w, setW] = useState(0);
  const gap = 12;
  const cell = w ? (w - gap * (cols - 1)) / cols : 0;
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width - (boxed ? 24 : 0))}
      style={[{ flexDirection: "row", flexWrap: "wrap", rowGap: gap, columnGap: gap, marginTop: 20, zIndex: 1 },
        boxed ? ({ padding: 12, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.38)", backdropFilter: "blur(6px)" } as ViewStyle) : null]}
    >
      {cell > 0 && stamps.map((s, i) => <View key={i} style={{ width: cell, alignItems: "center" }}>{s}</View>)}
    </View>
  );
}

/** دائرة الختم: الجديد ينزل بضربة مع أثر حبر، والهدية تلمع ذهبي */
function StampDot({ i, on, last, prizeIcon, isNew, order = 0, bonus, light, dark, ink, stampInk, glyph }: {
  i: number; on: boolean; last: boolean; prizeIcon?: string; isNew: boolean; order?: number; bonus: boolean;
  light: boolean; dark: boolean; ink: string; stampInk: string; glyph: (color: string) => React.ReactNode;
}) {
  const { c } = useTheme();
  // نفس ترتيب قواعد CSS: .stamp ← .on/.gift/.gift-on ← الوضع الليلي ← .ticket .top ← .light ← .bonus
  let bg = "transparent", bc = "rgba(255,255,255,0.5)", bs: "dashed" | "solid" = "dashed", col = ink;
  const gift = last && !on, giftOn = last && on;
  if (on) { bg = "#fff"; bc = "#fff"; bs = "solid"; }
  if (gift) { bs = "solid"; bc = c.gold2; col = c.gold2; }
  if (giftOn) { bg = c.gold2; bc = c.gold2; bs = "solid"; }
  if (dark && on) { bg = "#ece9e2"; bc = "#ece9e2"; }
  if (on) col = stampInk;
  if (light) bc = "rgba(43,29,14,0.35)";
  if (light && on) { bg = "#2b1d0e"; bc = "#2b1d0e"; col = "#f3e6cc"; }

  const d = 550 + order * 380;
  const sc = useSharedValue(isNew ? 2.6 : 0.5), rot = useSharedValue(isNew ? -35 : 0), op = useSharedValue(0), y = useSharedValue(isNew ? -30 : 0);
  const g = useSharedValue(0);
  useEffect(() => {
    if (isNew) {
      const sp = { stiffness: 700, damping: 13 };
      sc.value = withDelay(d, withSpring(1, sp));
      rot.value = withDelay(d, withSpring(0, sp));
      y.value = withDelay(d, withSpring(0, sp));
      op.value = withDelay(d, withTiming(1, { duration: 120 }));
    } else {
      const sp = { stiffness: 500, damping: 24 };
      sc.value = withDelay(150 + i * 50, withSpring(1, sp));
      op.value = withDelay(150 + i * 50, withTiming(1, { duration: 200 }));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    g.value = withTiming(bonus ? 1 : 0, { duration: 1200 });
  }, [bonus, g]);
  const st = useAnimatedStyle(() => ({ opacity: op.value, transform: [{ translateY: y.value }, { scale: sc.value }, { rotate: `${rot.value}deg` }] }));
  const goldSt = useAnimatedStyle(() => ({ opacity: g.value }));

  return (
    <View style={{ width: 48, height: 48 }}>
      <Animated.View style={[{ width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderStyle: bs, borderColor: bc, backgroundColor: bg, alignItems: "center", justifyContent: "center" }, st]}>
        {on && (
          <Animated.View pointerEvents="none" style={[{
            position: "absolute", inset: -2, borderRadius: 24, backgroundColor: c.gold, borderWidth: 2, borderColor: "#ffe2a3",
            boxShadow: "0px 0px 0px 2px rgba(255,226,163,0.35), 0px 0px 16px rgba(230,176,74,0.75)",
          } as ViewStyle, goldSt]} />
        )}
        {on ? (bonus ? <BonusGlyph g={g} glyph={glyph} col={col} /> : glyph(col)) : last ? <Wiggle><PrizeIcon icon={prizeIcon} size={22} color={col} /></Wiggle> : null}
      </Animated.View>
      {isNew && (
        <>
          <InkRing delay={d + 70} from={0.6} to={2.2} o={0.9} dur={700} color={bonus ? c.gold : c.gold2} />
          <InkRing delay={d + 150} from={0.8} to={1.7} o={0.7} dur={600} color={bonus ? "#ffe2a3" : "#fff"} />
          {bonus && <Spark delay={d + 100} />}
        </>
      )}
    </View>
  );
}

/** الختم الذهبي: لون الرمز يتحول للبني الغامق ويرجع ويا الذهبي */
function BonusGlyph({ g, glyph, col }: { g: SharedValue<number>; glyph: (c: string) => React.ReactNode; col: string }) {
  const a = useAnimatedStyle(() => ({ opacity: 1 - g.value }));
  const b = useAnimatedStyle(() => ({ opacity: g.value }));
  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={a}>{glyph(col)}</Animated.View>
      <Animated.View style={[{ position: "absolute" }, b]}>{glyph("#2b1d07")}</Animated.View>
    </View>
  );
}

function InkRing({ delay, from, to, o, dur, color }: { delay: number; from: number; to: number; o: number; dur: number; color: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: dur }));
  }, [delay, dur, p]);
  const st = useAnimatedStyle(() => ({ opacity: p.value === 0 ? 0 : o * (1 - p.value), transform: [{ scale: from + (to - from) * p.value }] }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", top: -6, left: -6, right: -6, bottom: -6, borderRadius: 99, borderWidth: 3, borderColor: color }, st]} />;
}

function Spark({ delay }: { delay: number }) {
  const { c } = useTheme();
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 1100 }));
  }, [delay, p]);
  const st = useAnimatedStyle(() => {
    const t = p.value;
    const sc = t < 0.5 ? interpolate(t, [0, 0.5], [0, 1.2]) : interpolate(t, [0.5, 1], [1.2, 1]);
    const o = t < 0.5 ? t * 2 : 2 - t * 2;
    return { opacity: o, transform: [{ translateY: -26 * t }, { scale: sc }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: -4, left: 0, right: 0, alignItems: "center" }, st]}>
      <T size={14} color={c.gold} lh={1.2} style={{ textShadowColor: "rgba(230,176,74,0.8)", textShadowRadius: 6, textShadowOffset: { width: 0, height: 0 } }}>✦</T>
    </Animated.View>
  );
}

function Wiggle({ children }: { children: React.ReactNode }) {
  const r = useSharedValue(0), s = useSharedValue(1);
  useEffect(() => {
    const q = 1600 / 3;
    r.value = withRepeat(withSequence(withTiming(15, { duration: q }), withTiming(-15, { duration: q }), withTiming(0, { duration: q }), withTiming(0, { duration: 1500 })), -1);
    s.value = withRepeat(withSequence(withTiming(1.15, { duration: 800 }), withTiming(1, { duration: 800 }), withTiming(1, { duration: 1500 })), -1);
  }, [r, s]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }, { scale: s.value }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

function Swing({ children }: { children: React.ReactNode }) {
  const r = useSharedValue(0);
  useEffect(() => {
    const q = 800 / 3;
    r.value = withRepeat(withSequence(withTiming(-10, { duration: q }), withTiming(8, { duration: q }), withTiming(0, { duration: q }), withTiming(0, { duration: 2500 })), -1);
  }, [r]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

function WonGift() {
  const s = useSharedValue(0), r = useSharedValue(-30);
  useEffect(() => {
    s.value = withSequence(withTiming(1.25, { duration: 350 }), withTiming(1, { duration: 350 }));
    r.value = withSequence(withTiming(10, { duration: 350 }), withTiming(0, { duration: 350 }));
  }, [s, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: `${r.value}deg` }] }));
  return <Animated.View style={st}><T size={76} lh={1.1}>🎁</T></Animated.View>;
}

function GiftNote({ n, onDone }: { n: number; onDone: () => void }) {
  const { c } = useTheme();
  useEffect(() => {
    const t = setTimeout(onDone, 4300);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <Animated.View entering={noteIn} exiting={FadeOut} style={{
      zIndex: 5, alignSelf: "center", marginBottom: 12, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: c.gold,
      boxShadow: "0px 10px 24px -10px rgba(230,176,74,0.9), 0px 0px 0px 3px rgba(255,255,255,0.6)",
    } as ViewStyle}>
      <T size={13.5} w={700} color="#2b1d07" lh={1.4}>🎁 +{n === 1 ? "ختم" : `${toAr(n)} أختام`} هدية من العرض</T>
    </Animated.View>
  );
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <View style={{ width: "46%", flexGrow: 1 }}>
      <T size={12} tone="ink3" lh={1.6}>{k}</T>
      <T w={700} size={15} lh={1.6}>{v}</T>
    </View>
  );
}

function Bump({ children }: { children: React.ReactNode }) {
  return <Animated.Text entering={bumpIn}>{children}</Animated.Text>;
}

/** خط منقط بعرض الحافة العليا (border-top: 2px dashed) */
function Dashed({ color }: { color: string }) {
  const [w, setW] = useState(0);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2 }}>
      {w > 0 && (
        <Svg width={w} height={2}>
          <Line x1={0} y1={1} x2={w} y2={1} stroke={color} strokeWidth={2} strokeDasharray="6 6" />
        </Svg>
      )}
    </View>
  );
}

/** حلقة العد التنازلي لصلاحية الرمز */
const ACircle = Animated.createAnimatedComponent(Circle);
function TimerRing({ left }: { left: number }) {
  const { c } = useTheme();
  const C = 2 * Math.PI * 22;
  const pct = Math.min(1, left / 60);
  const off = useSharedValue(C * (1 - pct));
  useEffect(() => {
    off.value = withTiming(C * (1 - pct), { duration: 250 });
  }, [pct, C, off]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: off.value }));
  return (
    <Svg viewBox="0 0 54 54" width={54} height={54} accessibilityLabel={`${Math.ceil(left)} ثانية`}>
      <Circle cx={27} cy={27} r={22} fill="none" stroke={c.cream2} strokeWidth={5} />
      <ACircle cx={27} cy={27} r={22} fill="none" stroke={left < 10 ? c.gold : c.forest700} strokeWidth={5} strokeLinecap="round" strokeDasharray={C} animatedProps={props} transform="rotate(-90 27 27)" />
      <SvgText x={27} y={32} textAnchor="middle" fontSize={14} fontWeight="700" fill={c.ink} fontFamily="IBMPlexSansArabic_700Bold">{Math.ceil(left)}</SvgText>
    </Svg>
  );
}

/** زر اسحب لعرض الرمز (من اليمين لليسار) */
function SlideToReveal({ onDone, resetKey }: { onDone: () => void; resetKey: number }) {
  const { c } = useTheme();
  const x = useSharedValue(0);
  const max = useSharedValue(200);
  const press = useSharedValue(1);
  useEffect(() => {
    x.value = withSpring(0, { stiffness: 400, damping: 30 });
  }, [resetKey, x]);

  const done = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDone();
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .onBegin(() => { press.value = withSpring(1.08); })
    .onChange((e) => { x.value = Math.max(-max.value, Math.min(0, x.value + e.changeX)); })
    .onFinalize(() => {
      press.value = withSpring(1);
      if (x.value < -max.value * 0.7) x.value = withSpring(-max.value, { stiffness: 400, damping: 30 }, (f) => { if (f) runOnJS(done)(); });
      else x.value = withSpring(0, { stiffness: 500, damping: 30 });
    });
  const tap = Gesture.Tap().onEnd(() => {
    // للي ما يحب السحب: الضغطة تكفي
    x.value = withSpring(-max.value, { stiffness: 300, damping: 26 }, (f) => { if (f) runOnJS(onDone)(); });
  });
  const g = Gesture.Exclusive(pan, tap);

  const knobSt = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scale: press.value }] }));
  const fillSt = useAnimatedStyle(() => ({ width: Math.abs(x.value) + 62 }));
  const hintSt = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [0, -max.value * 0.6], [1, 0], "clamp") }));
  const nudge = useSharedValue(0);
  useEffect(() => {
    nudge.value = withRepeat(withSequence(withTiming(-6, { duration: 600 }), withTiming(0, { duration: 600 })), -1);
  }, [nudge]);
  const nudgeSt = useAnimatedStyle(() => ({ transform: [{ translateX: nudge.value }] }));

  return (
    <View
      onLayout={(e) => { max.value = e.nativeEvent.layout.width - 62; }}
      style={{ height: 62, borderRadius: 999, backgroundColor: c.forest800, marginTop: 18, overflow: "hidden", alignItems: "center", justifyContent: "center", direction: "ltr" } as ViewStyle}
    >
      <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, right: 0, backgroundColor: "rgba(229, 184, 115, 0.25)", borderRadius: 999 }, fillSt]} />
      <Animated.View style={[{ flexDirection: "row", alignItems: "center", gap: 6 }, hintSt]}>
        <Animated.View style={[{ flexDirection: "row" }, nudgeSt]}>
          <ArrowIcon size={16} color="rgba(255,255,255,0.85)" /><ArrowIcon size={16} color="rgba(255,255,255,0.85)" />
        </Animated.View>
        <T size={15} w={600} color="rgba(255,255,255,0.85)">اسحب لعرض الرمز</T>
      </Animated.View>
      <GestureDetector gesture={g}>
        <Animated.View accessibilityRole="button" accessibilityLabel="عرض رمز QR" style={[{
          position: "absolute", top: 5, right: 5, width: 52, height: 52, borderRadius: 26, backgroundColor: c.gold2,
          alignItems: "center", justifyContent: "center", boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.25)", zIndex: 2,
        } as ViewStyle, knobSt]}>
          <QrIcon size={24} color={c.forest950} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

/* ---------- حركات دخول ---------- */
const qrIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ scale: 0.9 }] }, animations: { opacity: withTiming(1, { duration: 300 }), transform: [{ scale: withSpring(1) }] } };
};
const upIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 10 }] }, animations: { opacity: withTiming(1, { duration: 250 }), transform: [{ translateY: withSpring(0, { stiffness: 300, damping: 26 }) }] } };
};
const upIn500 = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 14 }] }, animations: { opacity: withDelay(500, withTiming(1, { duration: 250 })), transform: [{ translateY: withDelay(500, withSpring(0)) }] } };
};
const bumpIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: -10 }] }, animations: { opacity: withTiming(1, { duration: 200 }), transform: [{ translateY: withSpring(0) }] } };
};
const noteIn = () => {
  "worklet";
  const sp = { stiffness: 500, damping: 22 };
  return { initialValues: { opacity: 0, transform: [{ translateY: -14 }, { scale: 0.8 }] }, animations: { opacity: withTiming(1, { duration: 150 }), transform: [{ translateY: withSpring(0, sp) }, { scale: withSpring(1, sp) }] } };
};
const slideIn = (i: number, dx = 30, step = 80) => () => {
  "worklet";
  const d = i * step;
  return { initialValues: { opacity: 0, transform: [{ translateX: dx }] }, animations: { opacity: withDelay(d, withTiming(1, { duration: 250 })), transform: [{ translateX: withDelay(d, withSpring(0, { stiffness: 300, damping: 26 })) }] } };
};
