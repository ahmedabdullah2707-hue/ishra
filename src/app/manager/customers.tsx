/** الزبائن: بحث، حالة الزبائن (مؤشر + فلاتر)، منصة أوفى الزبائن، والقائمة (نفس dashboard/customers بالموقع) */
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { TextInput, View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { Gauge } from "@/components/charts";
import { DashScreen, dash } from "@/components/DashShell";
import { CrownArt } from "@/components/Art";
import { GiftIcon, SearchIcon } from "@/components/Icons";
import { T } from "@/components/T";
import { Card, Item, Press, SecH, Skel } from "@/components/ui";
import { useTheme } from "@/theme/theme";

type Status = "new" | "active" | "slipping" | "lost";
type Row = {
  membershipId: string; name: string | null; phone: string; visits: number; lastVisit: string | null; avgGapDays: number | null;
  daysSince: number; stamps: number; stampsRequired: number; openRewards: number; status: Status;
};
type Data = { rows: Row[]; everyone: Status[]; top: { name: string | null; phone: string; visits: number }[]; returnRate: number };

const LABEL: Record<Status, string> = { new: "جديد", active: "نشط", slipping: "بدأ ينقطع", lost: "منقطع" };
const PLURAL: Record<Status, string> = { new: "جدد", active: "نشطين", slipping: "بدأوا ينقطعون", lost: "منقطعين" };
const TONE: Record<Status, "mint" | "sky" | "amber" | "rose"> = { active: "mint", new: "sky", slipping: "amber", lost: "rose" };
const ORDER = ["active", "new", "slipping", "lost"] as const;

function ago(d: number) {
  if (d === 0) return "زار اليوم";
  if (d === 1) return "زار أمس";
  if (d === 2) return "قبل يومين";
  return d <= 10 ? `قبل ${d} أيام` : `قبل ${d} يوم`;
}
function every(d: number) {
  if (d === 1) return "يجي كل يوم";
  if (d === 2) return "كل يومين";
  return d <= 10 ? `كل ${d} أيام` : `كل ${d} يوم`;
}

export default function Customers() {
  const { c } = useTheme();
  const tc = (t: string) => ({ mint: [c.mint, c.mintBg], sky: [c.sky, c.skyBg], amber: [c.amber, c.amberBg], rose: [c.rose, c.roseBg] } as Record<string, [string, string]>)[t];
  const [d, setD] = useState<Data | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const qRef = useRef("");

  const load = useCallback(async (search = qRef.current) => {
    const r = await dash<Data>("customers", search ? `?q=${encodeURIComponent(search)}` : "");
    if (r.ok) setD(r.data);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const all = d?.rows ?? [];
  const rows = status ? all.filter((r) => r.status === status) : all;
  const total = (st: Status) => (d?.everyone ?? []).filter((x) => x === st).length;
  const count = (st: Status) => all.filter((r) => r.status === st).length;

  return (
    <DashScreen title="الزبائن" refresh={() => load()} style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, height: 50, borderRadius: 999, backgroundColor: c.paper, boxShadow: focus ? `0px 0px 0px 2px ${c.coral}` : `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
        <SearchIcon size={18} color={c.ink3} />
        <TextInput
          value={q} onChangeText={setQ} placeholder="ابحث بالاسم أو الرقم" placeholderTextColor={c.ink3} accessibilityLabel="بحث"
          returnKeyType="search" onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          onSubmitEditing={() => { qRef.current = q.trim(); load(q.trim()); }}
          style={{ flex: 1, fontSize: 15, color: c.ink, fontFamily: "IBMPlexSansArabic_400Regular", textAlign: "right", outlineStyle: "none" } as object}
        />
      </View>

      {!d ? (
        <View style={{ gap: 16 }}><Skel h={300} r={24} /><Skel h={260} r={24} /></View>
      ) : (
        <>
          <Card style={{ gap: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <T w={700}>حالة زبائنك</T>
              <T size={13} tone="ink2"><T size={13} w={700}>{d.returnRate}%</T> رجعولك أكثر من مرة</T>
            </View>
            <View style={{ marginBottom: -6 }}>
              <Gauge caption="زبون" total={d.everyone.length} segments={ORDER.map((st) => ({ label: PLURAL[st], value: total(st), color: tc(TONE[st])[0] }))} />
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {ORDER.map((st, i) => {
                const on = status === st;
                const [col, bg] = tc(TONE[st]);
                return (
                  <Item key={st} i={i} style={{ flex: 1 }}>
                    <Press onPress={() => setStatus(on ? null : st)} scale={0.96} accessibilityState={{ selected: on }} style={{
                      alignItems: "center", gap: 2, paddingVertical: 12, paddingHorizontal: 4, borderRadius: 18,
                      backgroundColor: on ? bg : c.paper, boxShadow: on ? `inset 0px 0px 0px 1.5px ${col}` : `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}`,
                    } as ViewStyle}>
                      <T display w={700} size={22} lh={1.1} color={col}>{count(st)}</T>
                      <T size={12} w={on ? 700 : 400} color={on ? c.ink : c.ink2} align="center">{PLURAL[st]}</T>
                    </Press>
                  </Item>
                );
              })}
            </View>
          </Card>

          {d.top.length > 0 && !status && !qRef.current && <Podium top={d.top} />}

          {status === "slipping" && (
            <View style={{ borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: c.warnBg }}>
              <T size={14} color={c.warn}>
                هذول الزبائن كانوا يزورون بانتظام، بس غيابهم هسه أطول من ضعف معدلهم.{" "}
                <T size={14} w={600} color={c.warn} style={{ textDecorationLine: "underline" }} onPress={() => router.push({ pathname: "/manager/messages/new", params: { to: "inactive" } })}>أرسلهم عرض</T>
              </T>
            </View>
          )}

          <SecH action={status ? <T size={13} w={600} color={c.brandText} onPress={() => setStatus(null)}>عرض الكل</T> : undefined}>
            {status ? LABEL[status] : "كل الزبائن"} · {rows.length}
          </SecH>

          {rows.length === 0 ? (
            <Card style={{ paddingVertical: 30 }}><T tone="ink2" align="center">ماكو زبائن بهذا الفلتر.</T></Card>
          ) : (
            <View style={{ gap: 8 }}>
              {rows.map((r, i) => {
                const pct = Math.min(100, Math.round((r.stamps / Math.max(1, r.stampsRequired)) * 100));
                const [col, bg] = tc(TONE[r.status]);
                return (
                  <Animated.View key={r.membershipId} entering={riseIn(Math.min(i, 12) * 40)} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start", padding: 14, borderRadius: 20, backgroundColor: c.paper, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
                    <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}>
                      <T size={17} w={700} color={col} lh={1.2}>{(r.name || "ز").trim().charAt(0)}</T>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={{ flexDirection: "row", gap: 8, justifyContent: "space-between", alignItems: "center" }}>
                        <T size={15} w={700} numberOfLines={1} style={{ flexShrink: 1 }}>{r.name || "زبون"}</T>
                        <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: bg }}>
                          <T size={11} w={700} color={col} lh={1.4}>{LABEL[r.status]}</T>
                        </View>
                      </View>
                      <T size={13} tone="ink2" style={{ marginTop: 2 }}>
                        {"⁦" + r.phone + "⁩"} · {r.visits} زيارة · {r.lastVisit ? ago(r.daysSince) : "ما زار بعد"}{r.avgGapDays ? ` · ${every(r.avgGapDays)}` : ""}
                      </T>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
                        <View style={{ flex: 1, height: 6, borderRadius: 9, backgroundColor: c.cream2, overflow: "hidden" }}>
                          <View style={{ width: `${pct}%`, height: "100%", borderRadius: 9, backgroundColor: c.coral }} />
                        </View>
                        <T size={13} tone="ink2">{r.stamps}/{r.stampsRequired}</T>
                        {r.openRewards > 0 && (
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                            <GiftIcon size={14} color={c.amber} />
                            {r.openRewards > 1 && <T size={12} w={700} color={c.amber}>×{r.openRewards}</T>}
                          </View>
                        )}
                      </View>
                    </View>
                  </Animated.View>
                );
              })}
            </View>
          )}
          <T size={13} tone="ink2">أرقام الزبائن مخفية جزئياً لحماية خصوصيتهم. للتواصل معهم استخدم حملات العودة.</T>
        </>
      )}
    </DashScreen>
  );
}

/** منصة التتويج لأوفى الزبائن */
function Podium({ top }: { top: { name: string | null; phone: string; visits: number }[] }) {
  const { c, mode } = useTheme();
  const P = [
    { pc: c.amber, pb: c.amberBg, h: 86 },
    { pc: mode === "dark" ? "#b9c4d0" : "#8a97a6", pb: "rgba(138, 151, 166, .16)", h: 62 },
    { pc: mode === "dark" ? "#e0a27a" : "#c07a4f", pb: "rgba(192, 122, 79, .15)", h: 46 },
  ];
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <T w={700}>أوفى زبائنك</T>
        <T size={13} tone="ink2">آخر 30 يوم</T>
      </View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end", paddingTop: 14 }}>
        {[1, 0, 2].map((rank) => {
          const t = top[rank];
          if (!t) return <View key={rank} style={{ flex: 1 }} />;
          const p = P[rank];
          const big = rank === 0;
          return (
            <View key={rank} style={{ flex: 1, alignItems: "center", gap: 3, minWidth: 0 }}>
              <View style={{ width: big ? 64 : 52, height: big ? 64 : 52, borderRadius: 99, backgroundColor: p.pb, alignItems: "center", justifyContent: "center", marginBottom: 4, boxShadow: `0px 0px 0px 3px ${c.paper}, 0px 0px 0px 5px ${p.pc}` } as ViewStyle}>
                <T size={big ? 24 : 20} w={700} color={p.pc} lh={1.2}>{(t.name || "ز").trim().charAt(0)}</T>
                {big && <Crown />}
              </View>
              <T size={14} w={700} numberOfLines={1} align="center">{t.name || "زبون"}</T>
              <T size={12} tone="ink2">{t.visits} زيارة</T>
              <Block h={p.h} bg={p.pb} delay={[150, 0, 300][rank]}>
                <T display w={700} size={22} color={p.pc}>{rank + 1}</T>
              </Block>
            </View>
          );
        })}
      </View>
      {top.length > 3 && (
        <View style={{ borderTopWidth: 1, borderColor: c.line }}>
          {top.slice(3).map((t, i) => (
            <View key={t.phone + i} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 2, borderTopWidth: i ? 1 : 0, borderColor: c.lineSoft }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.cream2, alignItems: "center", justifyContent: "center" }}>
                <T size={13} w={700} tone="ink2" lh={1.2}>{i + 4}</T>
              </View>
              <T w={700} numberOfLines={1} style={{ flex: 1 }}>{t.name || "زبون"}</T>
              <T size={13} tone="ink2">{t.visits} زيارة</T>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

function Block({ h, bg, delay, children }: { h: number; bg: string; delay: number; children: React.ReactNode }) {
  const s = useSharedValue(0);
  useEffect(() => {
    s.value = withDelay(delay, withTiming(1, { duration: 700 }));
  }, [s, delay]);
  const st = useAnimatedStyle(() => ({ opacity: s.value, transform: [{ translateY: (1 - s.value) * h / 2 }, { scaleY: s.value }] }));
  return (
    <Animated.View style={[{ width: "100%", height: h, marginTop: 6, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, backgroundColor: bg, alignItems: "center", paddingTop: 8 }, st]}>
      {children}
    </Animated.View>
  );
}

function Crown() {
  const y = useSharedValue(0), r = useSharedValue(-6);
  useEffect(() => {
    y.value = withRepeat(withSequence(withTiming(-3, { duration: 1200 }), withTiming(0, { duration: 1200 })), -1);
    r.value = withRepeat(withSequence(withTiming(6, { duration: 1200 }), withTiming(-6, { duration: 1200 })), -1);
  }, [y, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }] }));
  return <Animated.View style={[{ position: "absolute", top: -20 }, st]}><CrownArt /></Animated.View>;
}

const riseIn = (d: number) => () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 14 }] }, animations: { opacity: withDelay(d, withTiming(1, { duration: 450 })), transform: [{ translateY: withDelay(d, withSpring(0, { stiffness: 200, damping: 24 })) }] } };
};
