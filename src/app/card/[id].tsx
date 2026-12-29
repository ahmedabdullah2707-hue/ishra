/**
 * بطاقة الزبون (نفس CardView بالموقع): وجه للأختام وظهر لرمز QR ينقلب،
 * متابعة حية للختم من الموظف (ينطبع الختم وحدة ورا الثانية، والهدية بالذهبي)، احتفال بالمكافأة، والسجل.
 */
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing, FadeOut, interpolate, LinearTransition, runOnJS, useAnimatedProps, useAnimatedStyle, useSharedValue,
  withDelay, withSequence, withSpring, withTiming, type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Line, SvgXml, Text as SvgText } from "react-native-svg";
import { Image } from "expo-image";
import { CompleteMoment, type Won } from "@/components/CompleteMoment";
import { ArrowIcon, ClockIcon, GiftIcon, QrIcon, SparkleIcon, StampIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { PrizeIcon, defaultPrizeIcon, type PrizeIconKey } from "@/components/PrizeIcon";
import { VEIL } from "@/components/CardFlight";
import { DashRing } from "@/components/DashRing";
import { BlurView } from "expo-blur";
import { NATIVE_LOOK } from "@/lib/platform";
import { Dots } from "@/components/Hero";
import { MRow, Nudge, RowTitle, Shine, Thumb } from "@/components/rows";
import { StampGlyph } from "@/components/StampGlyph";
import { T } from "@/components/T";
import { Btn, Card, Item, PageBar, Screen, Segmented, Skel, Tag } from "@/components/ui";
import { api, fmtDate, timeAgo } from "@/lib/api";
import { lookFor, toAr } from "@/lib/card-design";
import { flight, measure, useFlight } from "@/lib/flight";
import { loadCard } from "@/lib/card-data";
import type { HistoryRow, Summary } from "@/lib/types";
import { splitBg } from "@/components/LoyaltyCard";
import { useTheme } from "@/theme/theme";
import { ARRIVE, DUR, EASE, enter, GLIDE, HIT, MOVE, SETTLE, STAMP_GAP } from "@/theme/motion";

const KIND: Record<string, [string, PrizeIconKey | "stamp"]> = {
  signup_bonus: ["هدية الانضمام", "gift"],
  campaign_bonus: ["هدية عرض العودة", "star"],
  stamp: ["ختم جديد", "stamp"],
  redeem: ["استلام هدية", "ticket"],
};

function flipTo(r: number, knock: number, deg: number) {
  "worklet";
  const back = Math.sin((Math.PI * r) / 180);
  return { transform: [{ perspective: 1600 }, { translateY: 5 * knock }, { scale: 1 - 0.06 * back - 0.012 * knock }, { rotateY: `${r + deg}deg` }] };
}

/** مدة نزول الطبّاگة لحد الضربة */
const DROP = 240;
/** أختام توها انطبعت: من أي خانة لأي خانة، ومتى تنزل أول وحدة */
type Fresh = { from: number; to: number; gifts: number; at: number };
const lastHit = (f: Fresh) => f.at + DROP + (f.to - f.from - 1) * STAMP_GAP;

const buzz = (n = 1) => {
  if (Platform.OS === "web") return;
  for (let k = 0; k < n; k++) setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), k * STAMP_GAP);
};

export default function CardScreen() {
  const { id, qr: q } = useLocalSearchParams<{ id: string; qr?: string }>();
  const [data, setData] = useState<{ summary: Summary; history: HistoryRow[] } | null>(null);
  const [missing, setMissing] = useState(false);
  // البطاقة طارت من المحفظة لهنا: هي حركة الدخول، فالصفحة ما تنسحب وما تطلع هيكل تحميل وراها
  const [flew] = useState(() => flight.get()?.id === id);
  useEffect(() => {
    loadCard(id).then((r) => (r.ok ? setData(r.data) : setMissing(true)));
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
      <Screen bare sticky still={flew}>
        <PageBar back="/(customer)" />
        {flew ? null : <><Skel h={430} r={30} style={{ marginTop: 6 }} />
        <Skel h={52} r={16} style={{ marginTop: 24 }} /></>}
      </Screen>
    );
  }
  return <CardView initial={data.summary} history={data.history} autoQr={q === "1"} flew={flew} />;
}

function CardView({ initial, history, autoQr, flew }: { initial: Summary; history: HistoryRow[]; autoQr: boolean; flew: boolean }) {
  const { c } = useTheme();
  const nav = useNavigation();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const topRef = useRef<any>(null);
  // البطاقة الطايرة توصل أول، وبعدها يبين وجه الصفحة بمكانها ويبدي محتواها
  const air = useFlight();
  const [ready, setReady] = useState(!flew);
  useEffect(() => { if (!air || air.arrived) setReady(true); }, [air]);
  const t0 = flew ? 0 : 60;
  /** البطاقة طلعت ترجع للمحفظة، فمكانها هنا يفرغ */
  const [gone, setGone] = useState(false);
  const [s, setS] = useState(initial);
  const [flipped, setFlipped] = useState(autoQr);
  const [qr, setQr] = useState<{ svg: string; exp: number } | null>(null);
  const [alive, setAlive] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [slam, setSlam] = useState(0);
  const [fresh, setFresh] = useState<Fresh | null>(null);
  /** العدد المكتوب يتبدل ويا الضربة، مو قبلها */
  const [count, setCount] = useState(initial.stamps);
  const holding = useRef(false);
  const [giftNote, setGiftNote] = useState(0);
  const [gold, setGold] = useState(false);
  const [won, setWon] = useState<Won | null>(null);
  const sRef = useRef(initial);
  const [tab, setTab] = useState<"info" | "log">("info");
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

  // الرمز ينطفي لحاله إذا خلصت صلاحيته وما وصل واحد جديد. العداد نفسه جوّا TimerRing حتى الصفحة ما تنرسم كل ثانية
  useEffect(() => {
    if (!qr) return;
    const left = qr.exp * 1000 - Date.now();
    setAlive(left > 0);
    const t = setTimeout(() => setAlive(false), Math.max(0, left));
    return () => clearTimeout(t);
  }, [qr]);

  // متابعة البطاقة: أول ما يختم الموظف، البطاقة تنقلب وينطبع الختم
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
          const prize = n.rewards.length > p.rewards ? n.rewards[n.rewards.length - 1]?.text ?? n.rewardText : null;
          const before = sRef.current;
          // البطاقة اللي كملت تبين كاملة أول: ينزل آخر ختم عليها، يطلع الاحتفال، ووراه تتبدل بالجديدة
          const shown = newCard ? { ...before, stamps: before.stampsRequired, lastStampAt: n.lastStampAt } : n;
          const added = shown.stamps - p.stamps;
          const f: Fresh | null = added > 0 ? { from: p.stamps, to: shown.stamps, gifts: Math.min(gifts, Math.max(0, added - 1)), at: flippedRef.current ? 460 : 120 } : null;
          if (f) {
            setFlipped(false);
            setSlam((x) => x + 1);
            setFresh(f);
            setGold(true);
            setTimeout(() => buzz(added), f.at + DROP);
            for (let k = 0; k < added; k++) setTimeout(() => setCount(f.from + k + 1), f.at + DROP + k * STAMP_GAP);
            setTimeout(() => setGold(false), lastHit(f) + 4000);
          } else if (!holding.current) setCount(shown.stamps);
          if (prize || newCard) {
            setFlipped(false);
            holding.current = true;
            const look = lookFor(before.stage, before.merchant.color, before.stageCount);
            const at = f ? lastHit(f) + 620 : 350;
            setTimeout(() => {
              setWon({
                title: prize ?? before.rewardText, icon: look.milestones.find((m) => m.title === prize)?.icon, done: n.cardsDone,
                card: { name: before.merchant.name, color: before.merchant.color, logoText: before.merchant.logoText, stampsRequired: before.stampsRequired, look },
                newCard: newCard && n.stage && n.stageCount > 1 ? n.stage.name : newCard ? "بطاقة جديدة" : null,
              });
            }, at);
            setTimeout(() => { holding.current = false; setFresh(null); setCount(sRef.current.stamps); setS(sRef.current); }, at + 800);
          }
          if (n.stamps !== p.stamps || n.rewards.length !== p.rewards || newCard) loadQr();
          prev.current = { stamps: n.stamps, rewards: n.rewards.length, cards: n.cardsDone, bonus: n.offer?.bonus ?? 0 };
          sRef.current = n;
          if (f || !holding.current) setS(shown);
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

  const remaining = Math.max(0, s.stampsRequired - count);
  const look = lookFor(s.stage, s.merchant.color, s.stageCount);
  // قلب البطاقة: ترجع شوية لورا بنص القلبة وترجع لمكانها، بدون ارتداد
  const rot = useSharedValue(flipped ? 180 : 0);
  useEffect(() => { rot.value = withTiming(flipped ? 180 : 0, { duration: 560, easing: EASE.move }); }, [flipped, rot]);
  // ضربة الختم تنزّل البطاقة كلها شوية
  const knock = useSharedValue(0);
  // القيم تنقرى هنا مباشرة: بالمتصفح ما تنتبه Reanimated لقيمة تنقرى جوّا دالة ثانية
  const frontSt = useAnimatedStyle(() => flipTo(rot.value, knock.value, 0));
  const backSt = useAnimatedStyle(() => flipTo(rot.value, knock.value, -180));
  // backface-visibility ما تخفي العناصر المتحركة داخل الوجه بالآيفون، فنخفي الوجه المقلوب كله بالشفافية
  const frontVis = useAnimatedStyle(() => ({ opacity: rot.value < 90 ? 1 : 0 }));
  const backVis = useAnimatedStyle(() => ({ opacity: rot.value >= 90 ? 1 : 0 }));
  useEffect(() => {
    if (!slam || !fresh) return;
    const dip = withSequence(withTiming(1, { duration: 70, easing: EASE.out }), withTiming(0, { duration: 260, easing: EASE.out }));
    const timers = Array.from({ length: fresh.to - fresh.from }, (_, k) => setTimeout(() => { knock.value = dip; }, fresh.at + DROP + k * STAMP_GAP));
    return () => timers.forEach(clearTimeout);
  }, [slam]); // eslint-disable-line react-hooks/exhaustive-deps
  const [faceH, setFaceH] = useState(0);

  const topBg = look.image ? null : splitBg(look.bg);
  const first = useRef(true);
  useEffect(() => { first.current = false; }, []);

  /** الرجوع: إذا البطاقة طارت من المحفظة ترجع تطير لمكانها */
  async function back() {
    if (!flipped && router.canGoBack() && flight.canClose(initial.id)) {
      const r = await measure(topRef.current);
      if (r && r.y > -r.h * 0.6 && flight.close(initial.id, r, <FaceTop s={s} still />, { stamps: s.stamps, stampsRequired: s.stampsRequired, rewards: s.rewards.length, rewardText: s.rewardText })) {
        setGone(true);
        nav.setOptions({ animation: "none" });
        return setTimeout(() => router.back(), VEIL);
      }
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(customer)" as never);
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen bare sticky still={flew}>
        <PageBar title={s.merchant.name} onBack={back} />

        {/* البطاقة: وجه للأختام وظهر للرمز */}
        <View style={{ marginTop: 6 }}>
          {giftNote > 0 && <GiftNote n={giftNote} onDone={() => setGiftNote(0)} />}
          <Animated.View key={ready ? "on" : "wait"} style={flew ? { opacity: ready ? 1 : 0 } : enter.up(0)}>
            {/* الوجه */}
            <Animated.View onLayout={(e) => setFaceH(e.nativeEvent.layout.height)} style={[{ backfaceVisibility: "hidden", borderRadius: 30, overflow: "hidden", boxShadow: c.shadow } as ViewStyle, frontSt, frontVis]} pointerEvents={flipped ? "none" : "auto"}>
              <View
                ref={topRef} collapsable={false}
                onLayout={() => { if (flew && flight.get()?.phase === "open") measure(topRef.current).then((r) => r && flight.land(initial.id, r)); }}
                style={[{ overflow: "hidden", opacity: gone ? 0 : 1 }, topBg ?? { backgroundColor: s.merchant.color }]}
              >
                {look.image ? (
                  <View style={{ position: "absolute", inset: 0 } as ViewStyle}><ImageBg uri={look.image} /></View>
                ) : (
                  <Dots gap={14} opacity={0.08} />
                )}
                <FaceTop s={s} delay={t0} slam={slam} fresh={fresh} gold={gold} />
              </View>
              {/* الخرم والخط المنقط */}
              <View style={{ height: 0, zIndex: 2 }}>
                <View style={{ position: "absolute", top: -14, left: -14, width: 28, height: 28, borderRadius: 14, backgroundColor: c.cream }} />
                <View style={{ position: "absolute", top: -14, right: -14, width: 28, height: 28, borderRadius: 14, backgroundColor: c.cream }} />
              </View>
              <Animated.View style={[flew ? enter.down(0) : null, { backgroundColor: c.paper, boxShadow: `0px 0px 0px 1px ${c.lineSoft}`, paddingTop: 24, paddingHorizontal: 20, paddingBottom: 20 } as ViewStyle]}>
                <Dashed color={c.line} />
                <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 12, columnGap: 16 }}>
                  <KV k="الجائزة الجاية" v={s.rewardText} />
                  <KV k="الأختام" v={<><Bump key={count}>{count}</Bump> / {s.stampsRequired}</>} />
                  <KV k="الباقي" v={remaining === 0 ? "مكتملة" : `${remaining} ${remaining === 1 ? "ختم" : "أختام"}`} />
                  <KV k="آخر زيارة" v={timeAgo(s.lastStampAt)} />
                </View>
                <SlideToReveal onDone={() => setFlipped(true)} resetKey={flipped ? 1 : 0} />
              </Animated.View>
            </Animated.View>

            {/* الظهر: رمز QR */}
            <Animated.View pointerEvents={flipped ? "auto" : "none"} style={[{
              position: "absolute", left: 0, right: 0, top: 0, height: faceH || undefined, backfaceVisibility: "hidden", borderRadius: 30, overflow: "hidden",
              backgroundColor: c.paper, boxShadow: c.shadow, alignItems: "center", justifyContent: "center",
            } as ViewStyle, backSt, backVis]}>
              <View style={{ padding: 22, width: "100%", alignItems: "center" }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10, alignSelf: "stretch" }}>
                  <T display w={700} size={19}>اعرضه على الموظف</T>
                  <TimerRing exp={qr?.exp ?? 0} />
                </View>
                <View accessibilityLabel="رمز QR" style={{ width: "100%", maxWidth: 220, aspectRatio: 1, backgroundColor: "#fff", borderRadius: 18, padding: 8 }}>
                  {qr && alive ? (
                    <Animated.View key={qr.exp} exiting={FadeOut} style={[enter.scale(), { flex: 1 }]}>
                      <SvgXml xml={qr.svg} width="100%" height="100%" />
                    </Animated.View>
                  ) : (
                    <Animated.View style={[enter.fade(), { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: c.skelA }]}>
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
          </Animated.View>
        </View>

        {ready && <>
        {/* عرض حملة */}
        {s.offer && (
          <Animated.View exiting={FadeOut} style={[enter.up(3), {
            marginTop: 16, overflow: "hidden", borderRadius: 24, padding: 20, paddingEnd: 84, gap: 4,
            backgroundImage: c.gift, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.dockStroke}`,
          } as ViewStyle]}>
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
          <Animated.View exiting={FadeOut} style={enter.fade()}>
            <T display w={700} size={19} lh={1.3} style={{ marginTop: 26, marginBottom: 12 }}>مكافآتك الجاهزة</T>
            <View style={{ gap: 10 }}>
              {s.rewards.map((r, i) => (
                <Animated.View key={r.id} layout={LinearTransition} exiting={FadeOut} style={enter.up(i)}>
                  <MRow>
                    {i === 0 ? <Nudge><Thumb bg={c.goldSoft}><GiftIcon size={30} color={c.gold} /></Thumb></Nudge> : <Thumb bg={c.goldSoft}><GiftIcon size={30} color={c.gold} /></Thumb>}
                    <View style={{ flex: 1 }}>
                      <RowTitle>{r.text}</RowTitle>
                      <T size={13} tone="ink2">اطلبها من الموظف · لغاية {fmtDate(r.expiresAt, true)}</T>
                    </View>
                  </MRow>
                </Animated.View>
              ))}
            </View>
          </Animated.View>
        )}

        <Animated.View style={[enter.up(3, t0), { marginTop: 24 }]}>
          <Segmented value={tab} onChange={setTab} options={[["info", "كيف تجمع"], ["log", "السجل"]]} />
        </Animated.View>
        {tab === "info" ? (
          <Animated.View key="info" style={[enter.up(4, first.current ? t0 : 0), { marginTop: 12 }]}>
            <Card style={{ gap: 6 }}>
              {([
                [<QrIcon key="a" size={22} color={c.brandText} />, "اعرض البطاقة عند الدفع", "اسحب الزر حتى يطلع الرمز، والموظف يمسحه."],
                [<StampIcon key="b" size={22} color={c.brandText} />, "تاخذ ختم بكل زيارة", `كل ${s.stampsRequired} أختام تطلعلك ${s.rewardText}.`],
                [<GiftIcon key="c" size={22} color={c.brandText} />, "استلم هديتك", "المكافأة تظهر هنا، واطلبها من الموظف بزيارتك الجاية."],
              ] as const).map(([ic, t, d], i) => (
                <Animated.View key={i} style={[enter.up(i, 60), { flexDirection: "row", gap: 14, alignItems: "center", paddingVertical: 10 }]}>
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
          <Animated.View key="log" style={[enter.up(), { marginTop: 12 }]}>
            {history.length === 0 ? (
              <Card style={{ paddingVertical: 30, paddingHorizontal: 16 }}><T size={13} tone="ink2" align="center">ماكو عمليات بعد.</T></Card>
            ) : (
              <View style={{ gap: 10 }}>
                {history.map((h, i) => (
                  <Item key={h.id} i={i} style={h.voided ? { opacity: 0.5 } : undefined}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: c.paper, borderRadius: 18, padding: 14, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
                      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.brandTint, alignItems: "center", justifyContent: "center" }}>
                        {KIND[h.kind]?.[1] === "stamp" ? <StampIcon size={20} color={c.brandText} /> : <PrizeIcon icon={KIND[h.kind]?.[1]} size={20} color={c.brandText} />}
                      </View>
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
        </>}
      </Screen>

      <CompleteMoment won={won} onClose={() => setWon(null)} />
    </View>
  );
}

const shadowTxt = { textShadowColor: "rgba(0,0,0,0.5)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 };

function ImageBg({ uri }: { uri: string }) {
  return <Image source={{ uri }} contentFit="cover" style={{ width: "100%", height: "100%" }} />;
}

/** وجه البطاقة: الشعار والاسم وشبكة الأختام. يستعمله وجه الصفحة، والبطاقة وهي راجعة للمحفظة (still) */
function FaceTop({ s, delay = 0, slam = 0, fresh = null, gold = false, still }: { s: Summary; delay?: number; slam?: number; fresh?: Fresh | null; gold?: boolean; still?: boolean }) {
  const { mode } = useTheme();
  const look = lookFor(s.stage, s.merchant.color, s.stageCount);
  const ms = look.milestones.length ? look.milestones : [{ at: s.stampsRequired, title: s.rewardText, kind: "free_item" as const }];
  const prizeIcons = new Map(ms.map((m) => [m.at, ("icon" in m && m.icon) || defaultPrizeIcon(m.kind)]));
  const light = !look.image && look.ink !== "#fff";
  return (
    <View style={{ paddingTop: 22, paddingHorizontal: 20, paddingBottom: 26 }}>
      <Animated.View style={[still ? null : enter.fade(delay), { flexDirection: "row", alignItems: "center", gap: 12, zIndex: 1 }]}>
        <View style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <Logo text={s.merchant.logoText} name={s.merchant.name} size={22} color={look.ink} />
        </View>
        <View style={{ flex: 1 }}>
          <T display w={700} size={22} lh={1.2} color={look.ink} style={look.image ? shadowTxt : undefined}>{s.merchant.name}</T>
          <T size={13} color={look.ink} style={[{ opacity: 0.8 }, look.image ? shadowTxt : null]}>
            {look.stageLabel ?? (s.customerName ? `بطاقة ${s.customerName}` : "بطاقة الولاء")}
          </T>
        </View>
      </Animated.View>
      <StampGrid
        cols={s.stampsRequired <= 5 ? s.stampsRequired : s.stampsRequired <= 8 ? 4 : 5}
        boxed={!!look.image}
        stamps={Array.from({ length: s.stampsRequired }, (_, i) => {
          const isNew = !!fresh && i >= fresh.from && i < fresh.to;
          return (
            <StampDot
              key={`${i}-${isNew ? `n${slam}` : `s${i < s.stamps}`}`}
              i={i} on={i < s.stamps} last={prizeIcons.has(i + 1)} prizeIcon={prizeIcons.get(i + 1)} isNew={isNew} at={fresh ? fresh.at + (i - fresh.from) * STAMP_GAP : 0}
              bonus={gold && !!fresh && fresh.gifts > 0 && i >= fresh.to - fresh.gifts && i < fresh.to}
              enterAt={still || slam > 0 ? null : delay} light={light} dark={mode === "dark"} ink={look.ink} stampInk={look.stampInk || s.merchant.color}
              glyph={(col) => <StampGlyph kind={look.stamp} size={24} color={col} logoText={s.merchant.logoText} name={s.merchant.name} />}
            />
          );
        })}
      />
    </View>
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
        boxed ? ({ padding: 12, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.38)", overflow: "hidden", ...(NATIVE_LOOK ? null : { backdropFilter: "blur(6px)" }) } as ViewStyle) : null]}
    >
      {boxed && NATIVE_LOOK && <BlurView intensity={18} style={{ position: "absolute", inset: 0 }} />}
      {cell > 0 && stamps.map((s, i) => <View key={i} style={{ width: cell, alignItems: "center" }}>{s}</View>)}
    </View>
  );
}

/** دائرة الختم. الجديد تنزّله طبّاگة الشعار: تنزل، تضغط، ترتفع، ويبقى الختم */
function StampDot({ i, on, last, prizeIcon, isNew, at, bonus, enterAt, light, dark, ink, stampInk, glyph }: {
  i: number; on: boolean; last: boolean; prizeIcon?: string; isNew: boolean; at: number; bonus: boolean; enterAt: number | null;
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

  const ring = NATIVE_LOOK && bs === "dashed";

  const mark = useSharedValue(isNew ? 0 : 1); // الختم نفسه، يبين لحظة الضربة
  const g = useSharedValue(0);
  useEffect(() => {
    if (isNew) mark.value = withDelay(at + DROP, withSpring(1, HIT));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { g.value = withTiming(bonus ? 1 : 0, { duration: 900, easing: EASE.move }); }, [bonus, g]);
  const st = useAnimatedStyle(() => ({ opacity: mark.value > 0 ? 1 : 0, transform: [{ scale: 0.86 + 0.14 * mark.value }] }));
  const goldSt = useAnimatedStyle(() => ({ opacity: g.value }));

  return (
    <Animated.View style={[isNew || enterAt == null ? null : enter.scale(i, enterAt), { width: 48, height: 48 }]}>
      {/* الخانة الفارغة تبقى تحت لحد ما تنزل الضربة */}
      {isNew && (NATIVE_LOOK
        ? <DashRing w={48} h={48} r={24} bw={2} color={light ? "rgba(43,29,14,0.35)" : "rgba(255,255,255,0.5)"} />
        : <View style={{ position: "absolute", inset: 0, borderRadius: 24, borderWidth: 2, borderStyle: "dashed", borderColor: light ? "rgba(43,29,14,0.35)" : "rgba(255,255,255,0.5)" }} />)}
      <Animated.View style={[{ width: 48, height: 48, borderRadius: 24, borderWidth: ring ? 0 : 2, borderStyle: ring ? "solid" : bs, borderColor: bc, backgroundColor: bg, alignItems: "center", justifyContent: "center" }, st]}>
        {ring && <DashRing w={48} h={48} r={24} bw={2} color={bc} />}
        {on && (
          <Animated.View pointerEvents="none" style={[{
            position: "absolute", inset: -2, borderRadius: 24, backgroundColor: c.gold, borderWidth: 2, borderColor: "#ffe2a3",
            boxShadow: "0px 0px 0px 2px rgba(255,226,163,0.35), 0px 0px 16px rgba(230,176,74,0.75)",
          } as ViewStyle, goldSt]} />
        )}
        {on ? (bonus ? <BonusGlyph g={g} glyph={glyph} col={col} /> : glyph(col)) : last ? <PrizeIcon icon={prizeIcon} size={22} color={col} /> : null}
      </Animated.View>
      {isNew && <InkRing delay={at + DROP} color={bonus ? c.gold2 : light ? "#2b1d0e" : "#fff"} />}
      {isNew && <Snap at={at} />}
    </Animated.View>
  );
}

/** طبّاگة المحفظة من الشعار: تتسارع لتحت، تنضغط، وترتفع وتختفي */
function Snap({ at }: { at: number }) {
  const y = useSharedValue(-104), o = useSharedValue(0), sq = useSharedValue(1);
  useEffect(() => {
    o.value = withDelay(at, withSequence(withTiming(1, { duration: 90 }), withDelay(DROP - 90 + 70, withTiming(0, { duration: 200, easing: EASE.exit }))));
    y.value = withDelay(at, withSequence(withTiming(0, { duration: DROP, easing: EASE.exit }), withDelay(70, withTiming(-46, { duration: 240, easing: EASE.move }))));
    sq.value = withDelay(at + DROP, withSequence(withTiming(0.86, { duration: 60 }), withTiming(1, { duration: 180, easing: EASE.out })));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }, { scale: sq.value * (1 - y.value / 420) }] }));
  return (
    <Animated.View pointerEvents="none" style={[{
      position: "absolute", top: -2, left: -2, width: 52, height: 52, borderRadius: 26, zIndex: 5, backgroundColor: "#f29a7c", borderWidth: 5, borderColor: "#163a44",
      boxShadow: "0px 14px 22px -10px rgba(0,0,0,0.5)",
    } as ViewStyle, st]} />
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

function InkRing({ delay, color }: { delay: number; color: string }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withDelay(delay, withTiming(1, { duration: 520, easing: EASE.out })); }, [delay, p]);
  const st = useAnimatedStyle(() => ({ opacity: p.value === 0 ? 0 : 0.75 * (1 - p.value), transform: [{ scale: 0.95 + 0.75 * p.value }] }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 99, borderWidth: 2, borderColor: color }, st]} />;
}

function GiftNote({ n, onDone }: { n: number; onDone: () => void }) {
  const { c } = useTheme();
  useEffect(() => {
    const t = setTimeout(onDone, 4300);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <Animated.View exiting={FadeOut} style={[enter.down(), {
      zIndex: 5, alignSelf: "center", marginBottom: 12, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: c.gold,
      boxShadow: "0px 10px 24px -10px rgba(230,176,74,0.9), 0px 0px 0px 3px rgba(255,255,255,0.6)",
    } as ViewStyle]}>
      <T size={13.5} w={700} color="#2b1d07" lh={1.4}>+{n === 1 ? "ختم" : `${toAr(n)} أختام`} هدية من العرض</T>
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
  return <Animated.Text style={enter.down()}>{children}</Animated.Text>;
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
function TimerRing({ exp }: { exp: number }) {
  const { c } = useTheme();
  const [left, setLeft] = useState(() => Math.max(0, exp - Date.now() / 1000));
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, exp - Date.now() / 1000));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [exp]);
  const C = 2 * Math.PI * 22;
  const pct = Math.min(1, left / 60);
  const off = useSharedValue(C * (1 - pct));
  useEffect(() => {
    off.value = withTiming(C * (1 - pct), { duration: 1000, easing: Easing.linear });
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

/** سهم يأشر لجهة السحب، مرة كل ٤ ثواني */
const HINT = {
  animationName: { "0%": { transform: [{ translateX: 0 }] }, "9%": { transform: [{ translateX: -9 }] }, "20%": { transform: [{ translateX: 0 }] }, "100%": { transform: [{ translateX: 0 }] } },
  animationDuration: "4000ms", animationDelay: "1600ms", animationIterationCount: "infinite", animationTimingFunction: "ease-in-out",
} as unknown as ViewStyle;

/** زر اسحب لعرض الرمز (من اليمين لليسار) */
function SlideToReveal({ onDone, resetKey }: { onDone: () => void; resetKey: number }) {
  const { c } = useTheme();
  const x = useSharedValue(0);
  const max = useSharedValue(200);
  const press = useSharedValue(1);
  useEffect(() => {
    x.value = withDelay(300, withTiming(0, GLIDE)); // بعد ما البطاقة تنقلب وما يبين
  }, [resetKey, x]);

  const done = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDone();
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .onBegin(() => { press.value = withTiming(1.05, { duration: DUR.tap }); })
    .onChange((e) => { x.value = Math.max(-max.value, Math.min(0, x.value + e.changeX)); })
    .onFinalize(() => {
      press.value = withTiming(1, ARRIVE);
      if (x.value < -max.value * 0.7) x.value = withTiming(-max.value, { duration: DUR.exit, easing: EASE.out }, (f) => { if (f) runOnJS(done)(); });
      else x.value = withSpring(0, { ...SETTLE, overshootClamping: true });
    });
  const tap = Gesture.Tap().onEnd(() => {
    // للي ما يحب السحب: الضغطة تكفي
    x.value = withTiming(-max.value, GLIDE, (f) => { if (f) runOnJS(onDone)(); });
  });
  const g = Gesture.Exclusive(pan, tap);

  const knobSt = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scale: press.value }] }));
  const fillSt = useAnimatedStyle(() => ({ width: Math.abs(x.value) + 62 }));
  const hintSt = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [0, -max.value * 0.6], [1, 0], "clamp") }));
  return (
    <GestureDetector gesture={g}>
    <View
      onLayout={(e) => { max.value = e.nativeEvent.layout.width - 62; }}
      style={{ height: 62, borderRadius: 999, backgroundColor: c.forest800, marginTop: 18, overflow: "hidden", alignItems: "center", justifyContent: "center", direction: "ltr" } as ViewStyle}
    >
      <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, right: 0, backgroundColor: "rgba(229, 184, 115, 0.25)", borderRadius: 999 }, fillSt]} />
      <Animated.View style={[{ flexDirection: "row", alignItems: "center", gap: 6 }, hintSt]}>
        <Animated.View style={[{ flexDirection: "row" }, HINT]}>
          <ArrowIcon size={16} color="rgba(255,255,255,0.85)" /><ArrowIcon size={16} color="rgba(255,255,255,0.85)" />
        </Animated.View>
        <T size={15} w={600} color="rgba(255,255,255,0.85)">اسحب لعرض الرمز</T>
      </Animated.View>
        <Animated.View accessibilityRole="button" accessibilityLabel="عرض رمز QR" style={[{
          position: "absolute", top: 5, right: 5, width: 52, height: 52, borderRadius: 26, backgroundColor: c.gold2,
          alignItems: "center", justifyContent: "center", boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.25)", zIndex: 2,
        } as ViewStyle, knobSt]}>
          <QrIcon size={24} color={c.forest950} />
        </Animated.View>
    </View>
    </GestureDetector>
  );
}

