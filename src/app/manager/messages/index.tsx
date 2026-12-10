/** الرسائل: أرقام، رسالة جديدة، فرص، التذكير التلقائي، والسجل (نفس MessagesHub بالموقع) */
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, View, type ViewStyle } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";
import { DashScreen, dash } from "@/components/DashShell";
import { ChevronIcon, MegaphoneIcon } from "@/components/Icons";
import { CountUp } from "@/components/Stats";
import { T } from "@/components/T";
import { Item, Press, Skel, Toggle, useToast } from "@/components/ui";
import { api, fmtDate, timeAgo } from "@/lib/api";
import { toAr } from "@/lib/card-design";
import { PERIOD_LABEL } from "@/lib/reminder-periods";
import { useAud, type Audience, type ReminderSettings } from "@/components/msg";
import { useTheme } from "@/theme/theme";

type HistoryItem = {
  id: string; kind: Audience; title: string | null; body: string; at: string; reach: number;
  endsAt?: string; pushed?: number; opened?: number; returned?: number; bonus?: number; days?: number | null;
  gift?: { title: string; days: number; used: number } | null;
};
type Stats = { sent: number; pushed: number; returned: number };
type Data = {
  kpis: { reach: number; returned: number; pushReady: number; customers: number };
  quota: { left: number; limit: number };
  counts: { inactive: number; near_reward: number; unredeemed: number };
  reminder: { settings: ReminderSettings; stats: Stats };
  history: HistoryItem[];
};

export default function Messages() {
  const { c } = useTheme();
  const { AUD, Ic } = useAud();
  const [d, setD] = useState<Data | null>(null);
  const [filter, setFilter] = useState<"any" | "all" | "offers">("any");
  const load = useCallback(async () => {
    const r = await dash<Data>("messages");
    if (r.ok) setD(r.data);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const list = useMemo(() => (d?.history ?? []).filter((h) => filter === "any" || (filter === "all" ? h.kind === "all" : h.kind !== "all")), [d, filter]);

  if (!d) return <DashScreen title="الرسائل"><View style={{ gap: 14 }}><Skel h={110} r={24} /><Skel h={90} r={22} /><Skel h={180} r={24} /></View></DashScreen>;
  const { kpis, quota, counts, reminder, history } = d;
  const chances = ([
    ["near_reward", counts.near_reward, "باقيلهم ختم واحد على الجائزة", "شجّعهم يكملون"],
    ["unredeemed", counts.unredeemed, "عندهم جائزة ما استلموها", "ذكّرهم ييجون ياخذوها"],
    ...(reminder.settings.enabled ? [] : [["inactive", counts.inactive, "ما زاروك من شهر أو أكثر", "شغّل التذكير"] as const]),
  ] as const).filter(([, n]) => n > 0);

  const box = { backgroundColor: c.paper, borderRadius: 24, padding: 16, gap: 12, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle;

  return (
    <DashScreen title="الرسائل" refresh={load} style={{ gap: 14 }}>
      {/* الأرقام */}
      <Item i={0}>
        <View style={{ backgroundColor: c.paper, borderRadius: 24, flexDirection: "row", paddingTop: 28, paddingHorizontal: 8, paddingBottom: 14, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
          {[
            [kpis.reach, "وصلتهم رسائلك"],
            [kpis.returned, "رجعوا بسببها"],
            [kpis.pushReady, `من ${toAr(kpis.customers)} مفعّلين الإشعارات`],
          ].map(([v, l], i) => (
            <View key={i} style={{ flex: 1, alignItems: "center", gap: 2, paddingHorizontal: 6, borderRightWidth: i ? 1 : 0, borderColor: c.lineSoft }}>
              <T display w={700} size={26} lh={1.2}><CountUp value={v as number} /></T>
              <T size={11.5} tone="ink3" lh={1.4} align="center">{l}</T>
            </View>
          ))}
          <T size={10.5} tone="ink3" style={{ position: "absolute", top: 6, left: 12 }}>آخر ٣٠ يوم</T>
        </View>
      </Item>

      {/* الإجراء الرئيسي */}
      <Item i={1}>
        <Press onPress={() => router.push("/manager/messages/new")} scale={0.98} style={{
          flexDirection: "row", alignItems: "center", gap: 14, padding: 18, borderRadius: 22, backgroundImage: c.hero, overflow: "hidden",
          boxShadow: "0px 16px 30px -18px rgba(15, 31, 36, .8)",
        } as ViewStyle}>
          <View pointerEvents="none" style={{ position: "absolute", right: -40, top: -60, width: 160, height: 160, borderRadius: 80, backgroundImage: "radial-gradient(closest-side, rgba(242,154,124,.35), transparent)" } as ViewStyle} />
          <View style={{ width: 50, height: 50, borderRadius: 16, backgroundColor: c.coral, alignItems: "center", justifyContent: "center" }}>
            <MegaphoneIcon size={24} color={c.onCoral} />
          </View>
          <View style={{ flex: 1 }}>
            <T size={18} w={700} color="#fff">رسالة جديدة</T>
            <T size={13} color="rgba(255,255,255,0.75)" style={{ marginTop: 2 }}>عرض أو خبر، لكل الزبائن أو لناس معينين</T>
          </View>
          <View style={{ opacity: 0.7 }}><ChevronIcon size={20} color="#fff" /></View>
        </Press>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingTop: 10, paddingHorizontal: 6 }}>
          {Array.from({ length: quota.limit }, (_, i) => (
            <View key={i} style={{ width: 18, height: 6, borderRadius: 99, backgroundColor: i < quota.limit - quota.left ? c.line : c.coral }} />
          ))}
          <T size={12} tone="ink3" style={{ marginStart: 6, flex: 1 }}>
            {quota.left > 0 ? `باقيلك ${toAr(quota.left)} رسائل لكل الزبائن هالأسبوع` : "خلصت رسائل الكل هالأسبوع. العروض لناس معينين بعدها متاحة"}
          </T>
        </View>
      </Item>

      {/* فرص جاهزة */}
      {chances.length > 0 && (
        <Item i={2}>
          <View style={box}>
            <T size={15.5} w={700}>فرص تستاهل رسالة</T>
            <View style={{ gap: 2, marginHorizontal: -6 }}>
              {chances.map(([k, n, what, act]) => (
                <Pressable key={k} onPress={() => router.push({ pathname: "/manager/messages/new", params: { to: k } })} style={({ pressed }) => ({
                  flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 14, backgroundColor: pressed ? c.cream2 : "transparent",
                })}>
                  <Ic k={k} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <T size={14.5} w={700}>{toAr(n)} زبون</T>
                    <T size={12.5} tone="ink3">{what}</T>
                  </View>
                  <View style={{ paddingVertical: 7, paddingHorizontal: 11, borderRadius: 999, backgroundColor: c.coralSoft }}>
                    <T size={12.5} w={700} color={c.coral2} lh={1.4}>{act}</T>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        </Item>
      )}

      {/* التذكير التلقائي */}
      <Item i={3}>
        <View style={box}><ReminderCard settings={reminder.settings} stats={reminder.stats} onChange={load} /></View>
      </Item>

      {/* السجل */}
      <Item i={4}>
        <View style={box}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <T size={15.5} w={700}>الرسائل السابقة</T>
            <View style={{ flexDirection: "row", gap: 4, padding: 3, borderRadius: 12, backgroundColor: c.cream2 }}>
              {([["any", "الكل"], ["all", "لكل الزبائن"], ["offers", "عروض"]] as const).map(([k, l]) => (
                <Pressable key={k} onPress={() => setFilter(k)} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 9, backgroundColor: filter === k ? c.paper : "transparent", boxShadow: filter === k ? c.shadowSm : undefined } as ViewStyle}>
                  <T size={12} w={600} lh={1.5} color={filter === k ? c.ink : c.ink2}>{l}</T>
                </Pressable>
              ))}
            </View>
          </View>
          {list.length === 0 ? (
            <View style={{ paddingVertical: 18, paddingHorizontal: 14, borderRadius: 14, backgroundColor: c.cream2 }}>
              <T size={13} tone="ink2" lh={1.7} align="center">{history.length === 0 ? "ما أرسلت رسائل بعد. أول رسالة ترسلها تظهر هنا مع نتائجها." : "ماكو رسائل بهذا النوع."}</T>
            </View>
          ) : (
            <View>{list.map((h, i) => <HistoryRow key={h.id} h={h} first={i === 0} />)}</View>
          )}
        </View>
      </Item>
    </DashScreen>
  );
}

function HistoryRow({ h, first }: { h: HistoryItem; first: boolean }) {
  const { c } = useTheme();
  const { AUD, Ic } = useAud();
  const [open, setOpen] = useState(false);
  const a = AUD[h.kind];
  const live = h.endsAt && new Date(h.endsAt).getTime() > Date.now();
  const rate = h.reach ? Math.round(((h.kind === "all" ? h.opened ?? 0 : h.returned ?? 0) / h.reach) * 100) : 0;
  return (
    <Pressable onPress={() => setOpen(!open)} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, paddingTop: first ? 2 : 12, paddingBottom: 12, borderTopWidth: first ? 0 : 1, borderColor: c.lineSoft }}>
      <Ic k={h.kind} />
      <Animated.View layout={LinearTransition} style={{ flex: 1, gap: 4, minWidth: 0 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
          <T size={14.5} w={700} style={{ flexShrink: 1 }}>{h.title ?? a.label}</T>
          <T size={13} tone="ink2">{timeAgo(h.at)}</T>
        </View>
        <T size={13} tone="ink2" lh={1.6} numberOfLines={open ? undefined : 1}>{h.body}</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 4, columnGap: 10 }}>
          <T size={12} tone="ink3">{h.title ? `${a.label} · ` : ""}{toAr(h.reach)} زبون</T>
          {h.kind === "all" ? <T size={12} tone="ink3">شافوها {toAr(h.opened ?? 0)}</T> : <T size={12} w={700} color={c.mint}>رجع {toAr(h.returned ?? 0)}</T>}
          {h.gift && <T size={12} w={700} color={c.amber}>🎁 {h.gift.title} · انستلمت {toAr(h.gift.used)}</T>}
          {live && <T size={12} w={700} color={c.coral2}>شغّال</T>}
        </View>
        <View style={{ height: 4, borderRadius: 99, backgroundColor: c.lineSoft, overflow: "hidden" }}>
          <View style={{ width: `${rate}%`, height: "100%", borderRadius: 99, backgroundColor: c.coral }} />
        </View>
        {open && (
          <Animated.View entering={FadeIn}>
            <T size={12.5} tone="ink2" lh={1.6}>
              {h.kind === "all"
                ? `وصلت على الموبايل لـ ${toAr(h.pushed ?? 0)}، والباقي يشوفونها داخل التطبيق.${h.gift ? ` الهدية: ${h.gift.title}، صالحة ${toAr(h.gift.days)} يوم.` : ""}`
                : `${h.gift ? `الهدية: ${h.gift.title}، صالحة ${toAr(h.gift.days)} يوم. ` : h.bonus ? `هدية الرجوع: ${toAr(h.bonus)} ${h.bonus === 1 ? "ختم" : "أختام"}. ` : "بدون هدية. "}${h.endsAt ? (live ? `العرض شغّال لحد ${arDate(h.endsAt)}.` : `انتهى ${arDate(h.endsAt)}.`) : ""}`}
            </T>
          </Animated.View>
        )}
      </Animated.View>
    </Pressable>
  );
}

/** نفس toLocaleDateString("ar-IQ"): ١٠‏/١٢‏/٢٠٢٦ */
const arDate = (iso: string) => toAr(fmtDate(iso, true));

function ReminderCard({ settings, stats, onChange }: { settings: ReminderSettings; stats: Stats; onChange: () => void }) {
  const { c } = useTheme();
  const toast = useToast();
  const { Ic } = useAud();
  const [on, setOn] = useState(settings.enabled);

  async function flip(v: boolean) {
    setOn(v);
    const r = await api("/api/dashboard/reminders", {
      enabled: v, period: settings.period, message: settings.message, bonusStamps: settings.bonusStamps, maxPerAbsence: settings.maxPerAbsence, gift: settings.gift,
    }, "PATCH");
    if (!r.ok) { setOn(!v); return toast(r.error, "error"); }
    toast(v ? "التذكير التلقائي شغّال" : "انطفى التذكير التلقائي", "ok");
    onChange();
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Ic k="inactive" />
        <View style={{ flex: 1, gap: 2 }}>
          <T size={15.5} w={700}>التذكير التلقائي</T>
          <T size={12.5} tone="ink3" lh={1.5}>{on ? `أي زبون يغيب ${PERIOD_LABEL[settings.period]} يوصله تذكير لحاله` : "مطفي. شغّله وخلي التطبيق يرجّع الغايبين عنك"}</T>
        </View>
        <Toggle on={on} onChange={flip} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.cream2 }}>
        <T size={13} tone="ink2" style={{ flex: 1 }}>
          {settings.gift ? `🎁 ${settings.gift.title} · ` : ""}انرسل <T size={13} w={700}>{toAr(stats.sent)}</T> · رجع <T size={13} w={700}>{toAr(stats.returned)}</T> <T size={11} tone="ink3">(٩٠ يوم)</T>
        </T>
        <T size={13} w={700} color={c.coral2} onPress={() => router.push({ pathname: "/manager/messages/new", params: { to: "inactive" } })}>الإعدادات</T>
      </View>
    </View>
  );
}
