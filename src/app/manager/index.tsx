/** لوحة التاجر الرئيسية: كارت اليوم، اختصارات المحل، الزيارات، والقمع (نفس dashboard/page بالموقع) */
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { AreaChart, Delta, Funnel, RangeTabs } from "@/components/charts";
import { DashScreen, dash } from "@/components/DashShell";
import { ClockIcon, MegaphoneIcon, QrIcon, UsersIcon } from "@/components/Icons";
import { CountUp } from "@/components/Stats";
import { T } from "@/components/T";
import { Btn, Card, Item, Press, SecH, Skel } from "@/components/ui";
import { fmtWeekday } from "@/lib/api";
import { PERIOD_LABEL, type Period } from "@/lib/reminder-periods";
import { useTheme } from "@/theme/theme";

type Home = {
  kpi: { customers: number; new_30: number; open_rewards: number };
  daily: { day: string; visits: number }[];
  week: { this_w: number; prev_w: number };
  funnel: { stamps: number; issued: number; redeemed: number };
  quota: { limit: number; used: number };
  reminder: { enabled: boolean; period: Period };
  cashiers: number;
};

const MONTHS = ["ك٢", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "ت١", "ت٢", "ك١"];
const label = (d: string) => {
  const [, m, day] = d.split("-").map(Number);
  return `${day} ${MONTHS[m - 1]}`;
};

export default function ManagerHome() {
  const { c } = useTheme();
  const [d, setD] = useState<Home | null>(null);
  const load = useCallback(async () => {
    const r = await dash<Home>("home");
    if (r.ok) setD(r.data);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!d) {
    return (
      <DashScreen>
        <View style={{ gap: 14 }}>
          <Skel h={300} r={28} />
          <Skel h={20} w={60} />
          <View style={{ flexDirection: "row", gap: 10 }}><Skel h={110} r={22} style={{ flex: 1 }} /><Skel h={110} r={22} style={{ flex: 1 }} /></View>
        </View>
      </DashScreen>
    );
  }
  const k = d.kpi;
  const weekDelta = d.week.prev_w > 0 ? ((d.week.this_w - d.week.prev_w) / d.week.prev_w) * 100 : null;
  const left = d.quota.limit - d.quota.used;
  const shortcuts = [
    { href: "/manager/messages/new", tone: "coral", icon: (col: string) => <MegaphoneIcon size={20} color={col} />, t: "أرسل عرض", dd: left > 0 ? `باقيلك ${left} هالأسبوع` : "خلصت رسائل هالأسبوع" },
    { href: "/manager/messages", tone: "sky", icon: (col: string) => <ClockIcon size={20} color={col} />, t: "التذكير التلقائي", dd: d.reminder.enabled ? `شغّال · بعد ${PERIOD_LABEL[d.reminder.period]}` : "مطفي" },
    { href: "/manager/more/staff", tone: "mint", icon: (col: string) => <UsersIcon size={20} color={col} />, t: "الموظفين", dd: d.cashiers ? `${d.cashiers} ${d.cashiers === 1 ? "كاشير" : "كاشيرية"}` : "ضيف كاشير" },
    { href: "/manager/more/poster", tone: "amber", icon: (col: string) => <QrIcon size={20} color={col} />, t: "رمز QR لمحلك", dd: "رابط محلك بالتطبيق" },
  ];
  const tone: Record<string, [string, string]> = { coral: [c.coralSoft, c.coral2], sky: [c.skyBg, c.sky], mint: [c.mintBg, c.mint], amber: [c.amberBg, c.amber] };
  const greet = new Date().getHours() < 12 ? "صباح الخير 👋" : "مساء الخير 👋";
  const today = d.daily.at(-1)?.visits ?? 0;
  const yesterday = d.daily.at(-2)?.visits ?? 0;

  return (
    <DashScreen refresh={load}>
      <View style={{ gap: 22 }}>
        <TodayHero greet={greet} date={fmtWeekday()} today={today} yesterday={yesterday} week={d.week.this_w} weekDelta={weekDelta} customers={k.customers} newMonth={k.new_30} />

        <View style={{ gap: 10 }}>
          <SecH>محلك</SecH>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {shortcuts.map((x, i) => (
              <Item key={x.href} i={i} style={{ width: "48%", flexGrow: 1 }}>
                <Press onPress={() => router.push(x.href as never)} scale={0.97} style={{ flex: 1, gap: 2, padding: 14, borderRadius: 22, backgroundColor: c.paper, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
                  <View style={{ width: 40, height: 40, borderRadius: 13, marginBottom: 8, backgroundColor: tone[x.tone][0], alignItems: "center", justifyContent: "center" }}>{x.icon(tone[x.tone][1])}</View>
                  <T size={15} w={700}>{x.t}</T>
                  <T size={13} tone="ink2">{x.dd}</T>
                </Press>
              </Item>
            ))}
          </View>
        </View>

        <View style={{ gap: 14 }}>
          <Reveal><VisitsHero daily={d.daily} /></Reveal>
          <Reveal>
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <T w={700}>الأختام والجوائز</T>
                <T size={13} tone="ink2">آخر ٣٠ يوم</T>
              </View>
              <Funnel steps={[{ label: "أختام", value: d.funnel.stamps }, { label: "جوائز طلعت", value: d.funnel.issued }, { label: "جوائز انستلمت", value: d.funnel.redeemed }]} />
              {k.open_rewards > 0 && (
                <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderStyle: "dashed", borderColor: c.line }}>
                  <T size={14} tone="ink2"><T size={16} w={700}>{k.open_rewards}</T> {k.open_rewards === 1 ? "جائزة تنتظر" : "جوائز تنتظر"} أصحابها يجون ياخذوها</T>
                </View>
              )}
            </Card>
          </Reveal>
        </View>
      </View>
    </DashScreen>
  );
}

/** الكارت الرئيسي: رقم اليوم كبير ومقارنته بأمس، رقمين ثانويين، وزر الختم */
function TodayHero({ greet, date, today, yesterday, week, weekDelta, customers, newMonth }: { greet: string; date: string; today: number; yesterday: number; week: number; weekDelta: number | null; customers: number; newMonth: number }) {
  const { mode } = useTheme();
  const dark = mode === "dark";
  const lc = "rgba(226, 240, 242, .6)";
  return (
    <Animated.View entering={heroIn} style={{
      overflow: "hidden", borderRadius: 28, padding: 20, gap: 16,
      backgroundImage: dark
        ? "radial-gradient(120% 90% at 100% 0%, rgba(111, 184, 196, .16), transparent 55%), linear-gradient(160deg, #1c3d46 0%, #17323a 55%, #132a31 100%)"
        : "radial-gradient(120% 90% at 100% 0%, rgba(111, 184, 196, .22), transparent 55%), linear-gradient(160deg, #1f4a55 0%, #173a44 50%, #112d35 100%)",
      boxShadow: dark
        ? "0px 0px 0px 1px rgba(255, 255, 255, .06), 0px 24px 48px -26px rgba(0, 0, 0, .7), inset 0px 1px 0px rgba(255, 255, 255, .08)"
        : "0px 24px 48px -26px rgba(12, 35, 40, .65), inset 0px 1px 0px rgba(255, 255, 255, .1)",
    } as ViewStyle}>
      <Orb size={220} color="rgba(111, 184, 196, .18)" style={{ top: -90, start: -60 }} dx={[0, -30, 10, 0]} dy={[0, 20, -10, 0]} dur={18000} />
      <Orb size={200} color="rgba(111, 184, 196, .1)" style={{ bottom: -110, end: -70 }} dx={[0, 25, -15, 0]} dy={[0, -15, 10, 0]} dur={22000} />
      <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
        <T display w={700} size={22} lh={1.3} color="#fff">{greet}</T>
        <T size={13} color={lc}>{date}</T>
      </View>

      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 14 }}>
        <View>
          <T size={12} color={lc} numberOfLines={1}>زيارات اليوم</T>
          <T display w={700} size={52} lh={1} color="#fff" style={{ marginTop: 4 }}><CountUp value={today} /></T>
        </View>
        <View style={{ alignItems: "flex-end", gap: 2, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: "rgba(255, 255, 255, .06)", boxShadow: "inset 0px 0px 0px 1px rgba(255, 255, 255, .08)" } as ViewStyle}>
          <T size={12} color={lc}>أمس</T>
          <T display w={700} size={22} lh={1.1} color="rgba(255, 255, 255, .85)"><CountUp value={yesterday} /></T>
          {today > 0 && <Delta onHero value={yesterday > 0 ? ((today - yesterday) / yesterday) * 100 : null} />}
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: "rgba(255, 255, 255, .06)", boxShadow: "inset 0px 0px 0px 1px rgba(255, 255, 255, .08)" } as ViewStyle}>
        <View style={{ flex: 1, gap: 2 }}>
          <T size={12} color={lc} numberOfLines={1}>هالأسبوع</T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <T display w={700} size={22} lh={1.1} color="#fff"><CountUp value={week} /></T>
            <Delta onHero tight size={11} value={weekDelta} />
          </View>
        </View>
        <View style={{ width: 1, alignSelf: "stretch", backgroundColor: "rgba(255, 255, 255, .1)" }} />
        <View style={{ flex: 1, gap: 2 }}>
          <T size={12} color={lc} numberOfLines={1}>زبائنك</T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <T display w={700} size={22} lh={1.1} color="#fff"><CountUp value={customers} /></T>
            {newMonth > 0 && (
              <View style={{ paddingVertical: 1, paddingHorizontal: 6, borderRadius: 999, backgroundColor: "rgba(127, 216, 176, .15)" }}>
                <T size={11} w={700} color="#8fe0bc" lh={1.4}>+{newMonth} جديد</T>
              </View>
            )}
          </View>
        </View>
      </View>

      <Btn onPress={() => router.push("/cashier")} style={{ minHeight: 54, borderRadius: 18, boxShadow: "0px 12px 26px -14px rgba(242, 154, 124, .75), inset 0px 1px 0px rgba(255, 255, 255, .35)" } as ViewStyle}
        icon={(col) => <QrIcon size={20} color={col} />}>
        <T size={17} w={700} color="#3a160a">اختم لزبون</T>
      </Btn>
    </Animated.View>
  );
}

/** كارت الزيارات مع تبديل المدة */
function VisitsHero({ daily }: { daily: { day: string; visits: number }[] }) {
  const [range, setRange] = useState<"7" | "30" | "90">("30");
  const n = Number(range);
  const { data, total, delta } = useMemo(() => {
    const cur = daily.slice(-n);
    const prev = daily.slice(-2 * n, -n);
    const total = cur.reduce((a, b) => a + b.visits, 0);
    const pt = prev.reduce((a, b) => a + b.visits, 0);
    return { data: cur.map((x) => ({ label: label(x.day), value: x.visits })), total, delta: prev.length === n && pt > 0 ? ((total - pt) / pt) * 100 : null };
  }, [daily, n]);
  return (
    <Card>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <View>
          <T size={13} tone="ink2">الزيارات</T>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            <T display w={700} size={34} lh={1.1}><CountUp value={total} /></T>
            <Delta value={delta} />
          </View>
          <T size={13} tone="ink2">مقارنة بالـ{n === 7 ? "أسبوع" : n === 30 ? "شهر" : "٣ أشهر"} اللي قبله</T>
        </View>
        <RangeTabs value={range} onChange={setRange} options={[["7", "أسبوع"], ["30", "شهر"], ["90", "٣ أشهر"]]} />
      </View>
      <AreaChart data={data} unit="زيارة" tone="light" />
    </Card>
  );
}

function Orb({ size, color, style, dx, dy, dur }: { size: number; color: string; style: ViewStyle; dx: number[]; dy: number[]; dur: number }) {
  const x = useSharedValue(0), y = useSharedValue(0);
  useEffect(() => {
    const q = dur / 3;
    x.value = withRepeat(withSequence(...dx.slice(1).map((v) => withTiming(v, { duration: q }))), -1);
    y.value = withRepeat(withSequence(...dy.slice(1).map((v) => withTiming(v, { duration: q }))), -1);
  }, [x, y, dx, dy, dur]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", width: size + 80, height: size + 80, margin: -40, borderRadius: size, backgroundImage: `radial-gradient(closest-side, ${color}, transparent)` } as ViewStyle, style, st]} />;
}

/** يظهر بانزلاق خفيف (Reveal بالموقع) */
function Reveal({ children }: { children: React.ReactNode }) {
  return <Animated.View entering={revealIn}>{children}</Animated.View>;
}

const heroIn = () => {
  "worklet";
  const sp = { stiffness: 260, damping: 26 };
  return { initialValues: { opacity: 0, transform: [{ translateY: 16 }, { scale: 0.98 }] }, animations: { opacity: withTiming(1, { duration: 300 }), transform: [{ translateY: withSpring(0, sp) }, { scale: withSpring(1, sp) }] } };
};
const revealIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 18 }] }, animations: { opacity: withDelay(100, withTiming(1, { duration: 400 })), transform: [{ translateY: withDelay(100, withSpring(0, { stiffness: 200, damping: 24 })) }] } };
};
