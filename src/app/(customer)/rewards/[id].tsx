/** هديتي: تذكرة الهدية والرمز المخفي يفتح بسحبة عند الكاشير (نفس GiftView بالموقع) */
import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Pressable, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn, FadeOut, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming,
} from "react-native-reanimated";
import Svg, { Line, SvgXml } from "react-native-svg";
import { CheckIcon, GiftIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { T } from "@/components/T";
import { Card, PageBar, Screen, Skel } from "@/components/ui";
import { api, fmtDate } from "@/lib/api";
import { toAr } from "@/lib/card-design";
import { SOURCE_LABEL, fmtCode } from "@/lib/gift-spec";
import { useTheme } from "@/theme/theme";

type Gift = {
  id: string; code: string; title: string; details: string | null; source: string;
  issuedAt: string; expiresAt: string; redeemedAt: string | null; status: "ready" | "used" | "expired";
  merchant: { name: string; color: string; logoText: string | null };
};
const daysLeft = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000));

export default function GiftScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [d, setD] = useState<{ gift: Gift; qr: string | null } | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    api<{ gift: Gift; qr: string | null }>(`/api/app/gift/${id}`).then((r) => (r.ok ? setD(r.data) : setMissing(true)));
  }, [id]);
  return (
    <Screen sticky>
      <PageBar title="هديتي" back="/rewards" />
      {missing ? (
        <Card style={{ marginTop: 8 }}><T tone="ink2" align="center">الهدية غير موجودة.</T></Card>
      ) : !d ? (
        <Skel h={470} r={28} style={{ marginTop: 8 }} />
      ) : (
        <GiftView gift={d.gift} qr={d.qr} />
      )}
    </Screen>
  );
}

function GiftView({ gift, qr }: { gift: Gift; qr: string | null }) {
  const { c } = useTheme();
  const [status, setStatus] = useState(gift.status);
  const [redeemedAt, setRedeemedAt] = useState(gift.redeemedAt);
  const [open, setOpen] = useState(false);
  const left = daysLeft(gift.expiresAt);

  // لما الكود مفتوح نتابع: إذا الكاشير سلّمها تنقلب الصفحة لحالها
  useEffect(() => {
    if (!open || status !== "ready") return;
    const t = setInterval(async () => {
      const r = await api<{ status: Gift["status"]; redeemedAt?: string | null }>(`/api/gifts/${gift.id}`);
      if (r.ok && r.data.status !== "ready") {
        setStatus(r.data.status);
        setRedeemedAt(r.data.redeemedAt ?? new Date().toISOString());
        setOpen(false);
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }, 3000);
    return () => clearInterval(t);
  }, [open, status, gift.id]);

  // الكود يتسكر لحاله بعد دقيقتين حتى ما يبقى مفتوح
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), 120_000);
    return () => clearTimeout(t);
  }, [open]);

  const dim = status !== "ready";

  return (
    <>
      <Animated.View entering={ticketIn} style={{ marginTop: 8, borderRadius: 28, overflow: "hidden", backgroundColor: c.paper, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
        {/* الوجه الأخضر */}
        <View style={{ gap: 8, paddingTop: 20, paddingHorizontal: 20, paddingBottom: 22, backgroundImage: c.hero, overflow: "hidden", filter: dim ? "saturate(0.4)" : undefined } as ViewStyle}>
          <View pointerEvents="none" style={{ position: "absolute", left: -60, top: -60, width: 220, height: 220, borderRadius: 110, backgroundImage: "radial-gradient(closest-side, rgba(230,176,74,.35), transparent)" } as ViewStyle} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 38, height: 38, borderRadius: 11, backgroundColor: gift.merchant.color, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              <Logo text={gift.merchant.logoText} name={gift.merchant.name} size={20} />
            </View>
            <View>
              <T size={14} w={700} color="#fff" lh={1.6}>{gift.merchant.name}</T>
              <T size={12} color="rgba(255,255,255,0.7)" lh={1.6}>{SOURCE_LABEL[gift.source] ?? "هدية"}</T>
            </View>
          </View>
          <View style={{ position: "absolute", left: 18, top: 18, zIndex: 1 }}>
            <Rock on={status === "ready"}>
              <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: c.gold, alignItems: "center", justifyContent: "center", boxShadow: "0px 10px 24px -10px rgba(230,176,74,.8)" } as ViewStyle}>
                <GiftIcon size={30} active color="#2b1d07" />
              </View>
            </Rock>
          </View>
          <T display w={700} size={28} lh={1.3} color="#fff" style={{ marginTop: 10, zIndex: 1 }}>{gift.title}</T>
          {gift.details ? <T size={14} lh={1.7} color="rgba(255,255,255,0.85)">{gift.details}</T> : null}
          <View style={{ marginTop: 4, flexDirection: "row" }}>
            {status === "ready" && <Chip warn={left <= 3}>{left <= 1 ? "تنتهي اليوم" : `صالحة ${toAr(left)} يوم · لحد ${fmtDate(gift.expiresAt)}`}</Chip>}
            {status === "used" && <Chip>انستلمت {redeemedAt ? fmtDate(redeemedAt) : ""}</Chip>}
            {status === "expired" && <Chip>انتهت {fmtDate(gift.expiresAt)}</Chip>}
          </View>
        </View>

        {/* القصّة */}
        <Cut />

        <View style={{ paddingTop: 8, paddingHorizontal: 18, paddingBottom: 22, minHeight: 230, justifyContent: "center" }}>
          {status === "used" ? (
            <Animated.View key="used" entering={popIn} style={{ alignItems: "center", gap: 6 }}>
              <Disc />
              <T size={18} w={700}>بالعافية!</T>
              <T size={13} tone="ink3">هالهدية انستلمت.</T>
            </Animated.View>
          ) : status === "expired" ? (
            <Animated.View key="exp" entering={FadeIn} style={{ alignItems: "center", gap: 6 }}>
              <T size={18} w={700} tone="ink2">انتهت صلاحيتها</T>
              <T size={13} tone="ink3">تابع رسائل المحل، يمكن تجيك هدية جديدة.</T>
            </Animated.View>
          ) : open && qr ? (
            <Animated.View key="qr" entering={qrIn} exiting={FadeOut.duration(150)} style={{ alignItems: "center", gap: 10 }}>
              <T size={13} w={700} color={c.coral2}>ورّي هالرمز للكاشير</T>
              <View style={{ width: 230, aspectRatio: 1, padding: 14, borderRadius: 20, backgroundColor: "#fff", boxShadow: `0px 0px 0px 1px ${c.lineSoft}, 0px 14px 30px -18px rgba(0,0,0,.5)` } as ViewStyle}>
                <SvgXml xml={qr} width="100%" height="100%" />
              </View>
              <T size={22} w={700} style={{ fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "ui-monospace, SFMono-Regular, Menlo, monospace" }), letterSpacing: 3, writingDirection: "ltr" }}>{fmtCode(gift.code)}</T>
              <Pressable onPress={() => setOpen(false)} style={{ alignSelf: "flex-start" }}>
                <T color={c.brandText} style={{ textDecorationLine: "underline" }}>اخفي الرمز</T>
              </Pressable>
            </Animated.View>
          ) : (
            <Animated.View key="closed" entering={FadeIn} exiting={FadeOut.duration(150)} style={{ alignItems: "center", gap: 6, paddingTop: 20, paddingHorizontal: 4, paddingBottom: 4 }}>
              <Veil />
              <T w={700}>الرمز مخفي</T>
              <T size={13} tone="ink3" style={{ marginBottom: 14 }}>افتحه بس لما توصل للكاشير</T>
              <SwipeOpen onOpen={() => setOpen(true)} />
            </Animated.View>
          )}
        </View>
      </Animated.View>

      {status === "ready" && (
        <View style={{ gap: 8, marginTop: 16 }}>
          {["روح للمحل واطلب هديتك", "اسحب وافتح الرمز يم الكاشير", "الكاشير يمسحه ويسلّمك هديتك"].map((t, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: c.paper, boxShadow: `0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundImage: c.hero, alignItems: "center", justifyContent: "center" } as ViewStyle}>
                <T size={12.5} w={700} color="#fff" lh={1.2}>{toAr(i + 1)}</T>
              </View>
              <T size={13.5} tone="ink2">{t}</T>
            </View>
          ))}
        </View>
      )}
    </>
  );
}

function Chip({ children, warn }: { children: React.ReactNode; warn?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999, backgroundColor: warn ? c.gold : "rgba(255,255,255,0.12)" }}>
      <T size={12.5} w={700} lh={1.4} color={warn ? "#2b1d07" : "#fff"}>{children}</T>
    </View>
  );
}

/** خط القص بين الوجه والرمز: نصف دائرتين وخط منقط */
function Cut() {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  return (
    <View style={{ height: 22, flexDirection: "row", alignItems: "center", backgroundColor: c.paper }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.cream, marginHorizontal: -11, zIndex: 1 }} />
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flex: 1, marginHorizontal: 8, height: 2 }}>
        {w > 0 && <Svg width={w} height={2}><Line x1={0} y1={1} x2={w} y2={1} stroke={c.line} strokeWidth={2} strokeDasharray="6 6" /></Svg>}
      </View>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.cream, marginHorizontal: -11, zIndex: 1 }} />
    </View>
  );
}

/** نقش مموّه يوحي بالرمز وهو مخفي */
function Veil() {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const cols = 9, gap = 6;
  const cell = w ? (w - 36 - gap * (cols - 1)) / cols : 0;
  return (
    <View pointerEvents="none" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 64, opacity: 0.14, filter: "blur(1.5px)", overflow: "hidden" } as ViewStyle}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap, paddingVertical: 6, paddingHorizontal: 18 }}>
        {cell > 0 && Array.from({ length: 36 }, (_, i) => {
          const n = i + 1;
          const o = n % 7 === 0 ? 0 : (n - 1) % 5 === 0 ? 0.6 : n % 3 === 0 ? 0.3 : 1;
          return <View key={i} style={{ width: cell, height: cell, borderRadius: 4, backgroundColor: c.ink, opacity: o }} />;
        })}
      </View>
    </View>
  );
}

/** سحبة للفتح (وتشتغل بالضغط هم) */
function SwipeOpen({ onOpen }: { onOpen: () => void }) {
  const { c } = useTheme();
  const x = useSharedValue(0);
  const max = useSharedValue(220);
  const fire = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTimeout(onOpen, 140);
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .onChange((e) => { x.value = Math.max(-max.value, Math.min(0, x.value + e.changeX)); })
    .onFinalize(() => {
      if (x.value < -max.value * 0.75) {
        x.value = withTiming(-max.value, { duration: 120 });
        runOnJS(fire)();
      } else x.value = withSpring(0, { stiffness: 500, damping: 30 });
    });
  const tap = Gesture.Tap().onEnd(() => {
    x.value = withSequence(withTiming(-24, { duration: 220 }), withTiming(0, { duration: 230 }));
  });
  const g = Gesture.Exclusive(pan, tap);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const fill = useAnimatedStyle(() => ({ width: Math.max(52, -x.value + 52) }));
  const fade = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [0, -max.value * 0.6], [1, 0], "clamp") }));
  return (
    <View
      accessibilityRole="button" accessibilityLabel="اسحب حتى تفتح الرمز"
      onLayout={(e) => { max.value = e.nativeEvent.layout.width - 52 - 8; }}
      style={{ width: "100%", height: 60, borderRadius: 999, backgroundColor: c.cream2, boxShadow: `inset 0px 0px 0px 1px ${c.lineSoft}`, overflow: "hidden", direction: "ltr" } as ViewStyle}
    >
      <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, right: 0, borderRadius: 999, backgroundColor: c.coralSoft }, fill]} />
      <Animated.View pointerEvents="none" style={[{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center", paddingRight: 40 } as ViewStyle, fade]}>
        <T size={14} w={700} tone="ink2">اسحب حتى تفتح الرمز</T>
      </Animated.View>
      <GestureDetector gesture={g}>
        <Animated.View style={[{
          position: "absolute", top: 4, right: 4, width: 52, height: 52, borderRadius: 26, backgroundColor: c.coral,
          alignItems: "center", justifyContent: "center", boxShadow: "0px 8px 18px -8px rgba(236,133,101,.9)",
        } as ViewStyle, knob]}>
          <T size={22} w={700} color={c.onCoral} lh={1.2}>←</T>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function Rock({ children, on }: { children: React.ReactNode; on: boolean }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (!on) return;
    const q = 900 / 3;
    r.value = withRepeat(withSequence(withTiming(-8, { duration: q }), withTiming(6, { duration: q }), withTiming(0, { duration: q }), withTiming(0, { duration: 2600 })), -1);
  }, [on, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

function Disc() {
  const { c } = useTheme();
  const s = useSharedValue(0);
  useEffect(() => {
    s.value = withSequence(withTiming(1.15, { duration: 300 }), withTiming(1, { duration: 200 }));
  }, [s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={[{ width: 68, height: 68, borderRadius: 34, backgroundColor: c.mintBg, alignItems: "center", justifyContent: "center", marginBottom: 6 }, st]}>
      <CheckIcon size={34} color={c.mint} />
    </Animated.View>
  );
}

const ticketIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 16 }] }, animations: { opacity: withTiming(1, { duration: 300 }), transform: [{ translateY: withSpring(0, { stiffness: 260, damping: 24 }) }] } };
};
const popIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ scale: 0.8 }] }, animations: { opacity: withTiming(1, { duration: 250 }), transform: [{ scale: withSpring(1) }] } };
};
const qrIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ scale: 0.92 }] }, animations: { opacity: withTiming(1, { duration: 300 }), transform: [{ scale: withSpring(1, { stiffness: 300, damping: 24 }) }] } };
};
