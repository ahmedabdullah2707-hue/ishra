/** رسالة جديدة: لمن، شنو تگول، الهدية، معاينة، وإرسال (نفس Composer بالموقع) */
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, View, type ViewStyle } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DashScreen, dash } from "@/components/DashShell";
import { GiftIcon, StampIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { useAud, type Audience, type ReminderSettings } from "@/components/msg";
import { T } from "@/components/T";
import { Btn, Card, Chips, Field, Input, Press, Sheet, Skel, Toggle, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { toAr } from "@/lib/card-design";
import { GIFT_QUICK, VALID_CHOICES, guessGiftKind, validLabel, type Gift } from "@/lib/gift-spec";
import { PERIOD_CHOICES, PERIOD_DAYS, PERIOD_LABEL, type Period } from "@/lib/reminder-periods";
import { alpha } from "@/lib/color";
import { useTheme } from "@/theme/theme";

type Data = {
  merchant: { name: string; color: string; logoText: string | null; reward: string };
  counts: Record<Audience, number>;
  quota: { left: number; limit: number };
  reminder: ReminderSettings;
};
const TO = ["all", "inactive", "near_reward", "unredeemed"] as const;
const LENGTH: [number, string][] = [[3, "٣ أيام"], [7, "أسبوع"], [14, "أسبوعين"], [30, "شهر"]];
const HINT: Record<Audience, string> = {
  all: "كل اللي عندهم بطاقة بمحلك",
  inactive: "يوصلهم تذكير تلقائي",
  near_reward: "باقيلهم ختم واحد",
  unredeemed: "جائزتهم جاهزة وما استلموها",
};

function ideas(to: Audience, name: string, reward: string): [string, string][] {
  switch (to) {
    case "all": return [
      ["منتج جديد", "جربوا [اسم المنتج] الجديد! متوفر من اليوم."],
      ["عرض محدود", "خصم ٢٠٪ على كل الطلبات لحد نهاية الأسبوع."],
      ["مناسبة", "عيد سعيد! هديتكم ختم إضافي بزيارتكم الجاية."],
      ["تغيير الدوام", "دوامنا الجديد من ٨ الصبح لـ ١٢ بالليل."],
    ];
    case "inactive": return [["اشتقنالك", `اشتقنالك! زورنا هالأسبوع وخذ ختم هدية على بطاقتك في ${name}.`], ["رجعتك تفرحنا", "صار وكت ما شفناك. عدنا أشياء جديدة تستاهل تجربها."]];
    case "near_reward": return [["باقي ختم", `باقيلك ختم واحد وتاخذ ${reward}! نشوفك قريب.`]];
    case "unredeemed": return [["جائزتك تنتظرك", `عندك ${reward} بانتظارك في ${name}. لا تخليها تنتهي!`]];
  }
}

type GiftType = "none" | "stamps" | "item";
const EMPTY_ITEM: Gift = { title: "", details: null, kind: "free_item", validDays: 7 };

export default function NewMessage() {
  const { to } = useLocalSearchParams<{ to?: string }>();
  const [d, setD] = useState<Data | null>(null);
  useEffect(() => {
    dash<Data>("compose").then((r) => r.ok && setD(r.data));
  }, []);
  const initialTo = TO.find((x) => x === to) ?? "all";
  if (!d) {
    return (
      <DashScreen title="رسالة جديدة" back={["/manager/messages", "الرسائل"]}>
        <View style={{ gap: 14 }}><Skel h={330} r={24} /><Skel h={260} r={24} /></View>
      </DashScreen>
    );
  }
  return <Composer key={initialTo} {...d} initialTo={initialTo} />;
}

function Composer({ merchant, initialTo, counts: initialCounts, quota, reminder }: Data & { initialTo: Audience }) {
  const { c, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { AUD, Ic } = useAud();
  const [to, setTo] = useState<Audience>(initialTo);
  const [auto, setAuto] = useState(reminder.enabled);
  const [period, setPeriod] = useState<Period>(reminder.period);
  const [remMsg, setRemMsg] = useState(reminder.message);
  const [remBonus, setRemBonus] = useState(reminder.bonusStamps);
  const [remMax, setRemMax] = useState(reminder.maxPerAbsence);
  const remType0: GiftType = reminder.gift ? "item" : reminder.bonusStamps > 0 ? "stamps" : "none";
  const [remType, setRemType] = useState<GiftType>(remType0);
  const [remItem, setRemItem] = useState<Gift>((reminder.gift as Gift | null) ?? EMPTY_ITEM);
  const days = PERIOD_DAYS[period];
  const [counts, setCounts] = useState(initialCounts);
  const first = ideas(initialTo, merchant.name, merchant.reward)[0];
  const [title, setTitle] = useState(initialTo === "all" || initialTo === "inactive" ? "" : first[0]);
  const [body, setBody] = useState(initialTo === "all" || initialTo === "inactive" ? "" : first[1]);
  const [bonus, setBonus] = useState(1);
  const [giftType, setGiftType] = useState<GiftType>("none");
  const [item, setItem] = useState<Gift>(EMPTY_ITEM);
  const [length, setLength] = useState(7);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const touched = useRef(false);

  useEffect(() => {
    let live = true;
    api<Record<Exclude<Audience, "all">, number>>(`/api/dashboard/segments?days=${days}`).then((r) => live && r.ok && setCounts((x) => ({ ...x, ...r.data })));
    return () => { live = false; };
  }, [days]);

  function pick(a: Audience) {
    setTo(a);
    if (!touched.current && a !== "inactive") {
      const [t, b] = a === "all" ? ["", ""] : ideas(a, merchant.name, merchant.reward)[0];
      setTitle(t);
      setBody(b);
    }
  }

  const n = counts[to];
  const isAll = to === "all";
  const isAuto = to === "inactive";
  const remTitle = `${merchant.name} اشتاقلك ☕`;
  const blocked = isAll && quota.left === 0;
  const gt = isAuto ? remType : isAll && giftType === "stamps" ? "none" : giftType;
  const gb = isAuto ? remBonus : bonus;
  const gi = isAuto ? remItem : item;
  const itemOk = gt !== "item" || gi.title.trim().length >= 2;
  const valid = title.trim().length >= 3 && body.trim().length >= 5 && n > 0 && !blocked && itemOk;
  const txt = isAuto ? remMsg : body;
  const shownBody = !txt ? txt
    : gt === "item" ? `${txt}\n🎁 هديتك: ${gi.title || "اسم الهدية"}. تلگاها بخانة الهدايا (صالحة ${validLabel(gi.validDays)}).`
    : gt === "stamps" && !isAll ? `${txt} (+${toAr(gb)} ختم هدية بزيارتك الجاية)` : txt;
  const giftPayload = gt === "item" ? { ...gi, title: gi.title.trim(), details: gi.details?.trim() || null } : null;
  const remChanged = auto !== reminder.enabled || period !== reminder.period || remMsg !== reminder.message || remMax !== reminder.maxPerAbsence
    || remType !== remType0 || (remType === "stamps" && remBonus !== reminder.bonusStamps) || (remType === "item" && JSON.stringify(remItem) !== JSON.stringify(reminder.gift));

  async function saveAuto() {
    setBusy(true);
    const r = await api("/api/dashboard/reminders", {
      enabled: auto, period, message: remMsg, bonusStamps: remType === "stamps" ? remBonus : 0, maxPerAbsence: remMax, gift: giftPayload,
    }, "PATCH");
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    toast(auto ? `انحفظ. أي زبون يغيب ${PERIOD_LABEL[period]} يوصله تذكير لحاله` : "انطفى التذكير التلقائي", "ok");
    router.navigate("/manager/messages");
  }

  async function send() {
    setBusy(true);
    const r = isAll
      ? await api<{ recipients: number }>("/api/dashboard/broadcast", { title, body, gift: giftPayload })
      : await api<{ targets: number }>("/api/dashboard/campaigns", {
          segment: to, segmentDays: days, title, message: body, bonusStamps: gt === "stamps" ? bonus : 0, durationDays: length, gift: giftPayload,
        });
    setBusy(false);
    setConfirm(false);
    if (!r.ok) return toast(r.error, "error");
    toast(`انرسلت لـ ${toAr(n)} زبون`, "ok");
    router.navigate("/manager/messages");
  }

  const sec = { gap: 14, padding: 16 } as ViewStyle;
  const Step = ({ i, t, opt }: { i: string; t: string; opt?: boolean }) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundImage: c.hero, alignItems: "center", justifyContent: "center" } as ViewStyle}>
        <T size={13} w={700} color="#fff" lh={1.2}>{i}</T>
      </View>
      <T size={16} w={700}>{t}</T>
      {opt && <T size={13} tone="ink2" style={{ marginLeft: "auto" }}>اختياري</T>}
    </View>
  );

  return (
    <DashScreen
      title="رسالة جديدة" back={["/manager/messages", "الرسائل"]} bottom={120 + 90} style={{ gap: 14 }}
      footer={
        <View style={{ position: "absolute", left: 12, right: 12, bottom: 100 + insets.bottom, zIndex: 30 }}>
          {isAuto ? (
            <Btn disabled={busy || remMsg.trim().length < 5 || !remChanged || !itemOk} onPress={saveAuto} style={{ boxShadow: "0px 14px 30px -12px rgba(0,0,0,.45)" } as ViewStyle}>
              <T size={15.5} w={700} color={busy || remMsg.trim().length < 5 || !remChanged || !itemOk ? c.ink3 : c.onCoral}>
                {busy ? "يحفظ…" : !remChanged ? (auto ? "التذكير شغّال ✓" : "التذكير مطفي") : auto ? (reminder.enabled ? "احفظ التغييرات" : "شغّل التذكير التلقائي") : "أطفي التذكير"}
              </T>
            </Btn>
          ) : (
            <Btn disabled={!valid || busy} onPress={() => setConfirm(true)} style={{ boxShadow: "0px 14px 30px -12px rgba(0,0,0,.45)" } as ViewStyle}>
              <T size={15.5} w={700} color={!valid || busy ? c.ink3 : c.onCoral}>{n === 0 ? "ماكو زبائن بهالمجموعة" : blocked ? "خلصت رسائل هالأسبوع" : `أرسل لـ ${toAr(n)} زبون`}</T>
            </Btn>
          )}
        </View>
      }
    >
      {/* ١. لمن */}
      <Card style={sec}>
        <Step i="١" t="لمن ترسل؟" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {(Object.keys(AUD) as Audience[]).map((a) => {
            const on = to === a;
            return (
              <Press key={a} onPress={() => pick(a)} scale={0.97} style={{
                width: "48%", flexGrow: 1, gap: 4, alignItems: "flex-start", paddingTop: 14, paddingHorizontal: 12, paddingBottom: 12, borderRadius: 16,
                backgroundColor: on ? c.coralSoft : mode === "dark" ? "#132a30" : c.cream,
                boxShadow: on ? `0px 0px 0px 2px ${c.coral}` : `0px 0px 0px 1px ${c.lineSoft}`,
              } as ViewStyle}>
                <View style={{ marginBottom: 4 }}><Ic k={a} size={34} r={10} /></View>
                <T size={14} w={700} lh={1.35}>{AUD[a].label}</T>
                <T size={11.5} tone="ink2" lh={1.45}>{HINT[a]}</T>
                <View style={{ marginTop: 6, paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: on ? c.coral : c.paper, boxShadow: on ? undefined : `0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
                  <T size={12} w={700} lh={1.4} color={on ? c.onCoral : c.ink}>{toAr(counts[a])} زبون</T>
                </View>
              </Press>
            );
          })}
        </View>
        {isAuto && (
          <Animated.View entering={FadeIn} exiting={FadeOut} layout={LinearTransition} style={{
            gap: 14, padding: 14, borderRadius: 16, backgroundColor: c.skyBg, boxShadow: `inset 0px 0px 0px 1px ${alpha(c.sky, 0.25)}`,
          } as ViewStyle}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <T size={15} w={700}>تذكير تلقائي</T>
                <T size={12.5} tone="ink2" lh={1.5}>{auto ? "شغّال: التطبيق يرسل لحاله لكل زبون يغيب" : "مطفي: ماكو تذكير يوصل للغايبين"}</T>
              </View>
              <Toggle on={auto} onChange={setAuto} />
            </View>
            <View style={{ gap: 8, opacity: auto ? 1 : 0.45 }}>
              <T size={14} w={500} tone="ink2">ذكّر الزبون إذا غاب</T>
              <Chips value={period} onChange={setPeriod} options={PERIOD_CHOICES.map((p) => [p, PERIOD_LABEL[p]] as [Period, string])} />
              <T size={13} tone="ink2">هسه {toAr(counts.inactive)} زبون غايب أكثر من {PERIOD_LABEL[period]}.</T>
            </View>
          </Animated.View>
        )}
        {isAll && (
          <View style={{ paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.cream2 }}>
            <T size={12.5} color={blocked ? c.danger : c.ink2}>
              {blocked ? "خلصت رسائل الكل هالأسبوع. تگدر ترسل عرض لناس معينين." : `باقيلك ${toAr(quota.left)} من ${toAr(quota.limit)} رسائل لكل الزبائن هالأسبوع`}
            </T>
          </View>
        )}
      </Card>

      {/* ٢. الرسالة */}
      <Card style={sec}>
        <Step i="٢" t="شنو تگول؟" />
        {isAuto ? (
          <>
            <ChipRow items={ideas("inactive", merchant.name, merchant.reward).map(([t, b]) => [t, remMsg === b, () => setRemMsg(b)])} />
            <Field label={<T size={14} w={500} tone="ink2">الرسالة <T size={13} tone="ink2">{toAr(remMsg.length)}/٢٠٠</T></T>}>
              <Input area multiline maxLength={200} value={remMsg} onChangeText={setRemMsg} />
              <T size={13} tone="ink2">العنوان يطلع لحاله: «{remTitle}»</T>
            </Field>
          </>
        ) : (
          <>
            <ChipRow items={ideas(to, merchant.name, merchant.reward).map(([t, b]) => [t, title === t && body === b, () => { setTitle(t); setBody(b); }])} />
            <Field label="العنوان">
              <Input maxLength={40} value={title} placeholder="مثلاً: منتج جديد" onChangeText={(v) => { touched.current = true; setTitle(v); }} />
            </Field>
            <Field label={<T size={14} w={500} tone="ink2">الرسالة <T size={13} tone="ink2">{toAr(body.length)}/{toAr(isAll ? 220 : 200)}</T></T>}>
              <Input area multiline maxLength={isAll ? 220 : 200} value={body} placeholder="اكتب العرض أو الخبر" onChangeText={(v) => { touched.current = true; setBody(v); }} />
            </Field>
          </>
        )}
      </Card>

      {/* ٣. الهدية */}
      <Card style={sec}>
        <Step i="٣" t={isAll ? "هدية؟" : "هدية تشجعهم يجون"} opt />
        <GiftPicker
          type={gt} setType={isAuto ? setRemType : setGiftType} allowStamps={!isAll}
          bonus={gb} setBonus={isAuto ? setRemBonus : setBonus}
          item={gi} setItem={isAuto ? setRemItem : setItem}
        />
        {isAuto ? (
          <Field label="كم مرة نذكّره لحد ما يرجع">
            <Chips value={remMax} onChange={setRemMax} options={[1, 2, 3, 4].map((x) => [x, x === 1 ? "مرة وحدة" : `${toAr(x)} مرات`] as [number, string])} />
          </Field>
        ) : !isAll && gt !== "item" ? (
          <Field label="العرض يبقى شغّال">
            <Chips value={length} onChange={setLength} options={LENGTH} />
          </Field>
        ) : null}
        {!isAll && <T size={13} tone="ink2">{isAuto ? `يوصل بين ١٠ الصبح و٨ بالليل، مرة وحدة كل ${PERIOD_LABEL[period]}. تشوف بالرسائل كم واحد رجع.` : "تشوف بعدين كم واحد منهم رجع بسبب هالعرض."}</T>}
      </Card>

      {/* المعاينة */}
      <View style={{ gap: 8 }}>
        <T size={13} tone="ink2">هيج توصل للزبون</T>
        <View style={{ borderRadius: 34, paddingTop: 28, paddingHorizontal: 14, paddingBottom: 60, minHeight: 260, backgroundImage: "linear-gradient(160deg, #1f3b33, #0b1512 70%)", boxShadow: "inset 0px 0px 0px 8px #101614, 0px 20px 40px -24px rgba(0,0,0,.6)" } as ViewStyle}>
          <T display size={46} w={400} color="#fff" align="center" lh={1.3} style={{ marginBottom: 18, opacity: 0.9, fontFamily: "NotoNaskhArabic_400Regular" }}>٩:٤١</T>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start", padding: 12, borderRadius: 20, backgroundColor: "rgba(255,255,255,.86)", backdropFilter: "blur(12px)" } as ViewStyle}>
            <View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: merchant.color, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              <Logo text={merchant.logoText} name={merchant.name} size={16} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                <T size={13} w={700} color="#111" style={{ flexShrink: 1 }}>{isAuto ? remTitle : `${merchant.name}: ${title || "العنوان"}`}</T>
                <T size={13} color="#5c6367">هسه</T>
              </View>
              <T size={13} color="#111">{shownBody || "نص الرسالة يظهر هنا"}</T>
            </View>
          </View>
        </View>
      </View>

      <Sheet open={confirm} onClose={() => setConfirm(false)} title="تأكيد الإرسال">
        <View style={{ gap: 14 }}>
          <View style={{ gap: 1, borderRadius: 14, overflow: "hidden", backgroundColor: c.lineSoft }}>
            {[
              ["لمن", AUD[to].label],
              ["العدد", `${toAr(n)} زبون`],
              ["الهدية", gt === "item" ? `${gi.title} · صالحة ${validLabel(gi.validDays)}` : gt === "stamps" ? `+${toAr(gb)} ختم · ${LENGTH.find(([x]) => x === length)?.[1]}` : "بدون"],
            ].map(([k, v]) => (
              <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: c.paper }}>
                <T size={14} tone="ink3">{k}</T>
                <T size={14} w={700} style={{ flexShrink: 1 }}>{v}</T>
              </View>
            ))}
          </View>
          <T size={13} tone="ink2">بعد الإرسال ما تگدر تسحبها.</T>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Btn loading={busy} disabled={busy} onPress={send} style={{ flex: 1 }}>أرسل هسه</Btn>
            <Btn kind="ghost" full={false} onPress={() => setConfirm(false)}>رجوع</Btn>
          </View>
        </View>
      </Sheet>
    </DashScreen>
  );
}

/** شريط اقتراحات نص جاهز (chips) */
function ChipRow({ items }: { items: [string, boolean, () => void][] }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {items.map(([l, on, fn]) => (
        <Press key={l} onPress={fn} style={{ borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13, backgroundColor: on ? c.coral : c.paper, boxShadow: on ? undefined : `inset 0px 0px 0px 1.5px ${c.line}` } as ViewStyle}>
          <T size={13} w={on ? 600 : 400} color={on ? c.onCoral : c.ink2} lh={1.5}>{l}</T>
        </Press>
      ))}
    </View>
  );
}

/** نوع الهدية: بدون، أختام، أو هدية حقيقية بخانة الهدايا */
function GiftPicker({ type, setType, allowStamps, bonus, setBonus, item, setItem }: {
  type: GiftType; setType: (t: GiftType) => void; allowStamps: boolean;
  bonus: number; setBonus: (n: number) => void; item: Gift; setItem: (g: Gift) => void;
}) {
  const { c, mode } = useTheme();
  const opts: [GiftType, string, (col: string) => React.ReactNode][] = [
    ["none", "بدون", (col) => <View style={{ width: 12, height: 2, borderRadius: 2, backgroundColor: col }} />],
    ...(allowStamps ? [["stamps", "أختام", (col: string) => <StampIcon size={18} color={col} />] as [GiftType, string, (col: string) => React.ReactNode]] : []),
    ["item", "هدية", (col) => <GiftIcon size={18} color={col} />],
  ];
  const [w, setW] = useState(0);
  const idx = Math.max(0, opts.findIndex(([k]) => k === type));
  const seg = w ? (w - 8 - 4 * (opts.length - 1)) / opts.length : 0;
  const bg = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(-(idx * (seg + 4)), { stiffness: 500, damping: 36 }) }] }), [idx, seg]);
  return (
    <View style={{ gap: 14 }}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: "row", gap: 4, padding: 4, borderRadius: 16, backgroundColor: c.cream2 }}>
        {seg > 0 && <Animated.View style={[{ position: "absolute", top: 4, bottom: 4, right: 4, width: seg, borderRadius: 12, backgroundColor: mode === "dark" ? "#1d363d" : c.paper, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle, bg]} />}
        {opts.map(([k, l, ic]) => {
          const on = type === k;
          return (
            <Pressable key={k} onPress={() => setType(k)} style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 11, paddingHorizontal: 6, borderRadius: 12 }}>
              {ic(on ? c.coral2 : c.ink3)}
              <T size={14} w={700} color={on ? c.ink : c.ink2} lh={1.6}>{l}</T>
            </Pressable>
          );
        })}
      </View>
      {type === "stamps" && (
        <Animated.View key="s" entering={upIn}>
          <Field label="تنضاف على بطاقته بزيارته الجاية">
            <Chips value={bonus} onChange={setBonus} options={[1, 2, 3].map((b) => [b, `+${toAr(b)} ختم`] as [number, string])} />
          </Field>
        </Animated.View>
      )}
      {type === "item" && (
        <Animated.View key="i" entering={upIn} style={{ gap: 12 }}>
          <Chips value={GIFT_QUICK.find((q) => q.title === item.title)?.title ?? null} onChange={(t) => { const q = GIFT_QUICK.find((x) => x.title === t)!; setItem({ ...item, title: q.title, kind: q.kind }); }} options={GIFT_QUICK.map((q) => [q.title, q.title] as [string, string])} />
          <Field label="اسم الهدية">
            <Input maxLength={40} value={item.title} placeholder="مثلاً: قهوة مجانية" onChangeText={(v) => setItem({ ...item, title: v, kind: guessGiftKind(v) })} />
          </Field>
          <Field label={<T size={14} w={500} tone="ink2">التفاصيل <T size={13} tone="ink2">(اختياري)</T></T>}>
            <Input maxLength={120} value={item.details ?? ""} placeholder="مثلاً: أي مشروب حجم وسط، ما تنجمع ويه عروض ثانية" onChangeText={(v) => setItem({ ...item, details: v })} />
          </Field>
          <Field label="صالحة لمدة">
            <Chips value={item.validDays} onChange={(v) => setItem({ ...item, validDays: v })} options={VALID_CHOICES} />
          </Field>
          <View style={{
            flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16,
            backgroundColor: mode === "dark" ? "#132a30" : c.cream, backgroundImage: `linear-gradient(135deg, ${c.amberBg}, transparent)`,
            boxShadow: `inset 0px 0px 0px 1.5px ${alpha(c.gold, 0.45)}`,
          } as ViewStyle}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.gold, alignItems: "center", justifyContent: "center" }}>
              <GiftIcon size={20} color="#2b1d07" />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T size={15} w={700}>{item.title || "اسم الهدية"}</T>
              <T size={12} tone="ink2" lh={1.6}>توصل بخانة الهدايا عند الزبون، ويستلمها بكود يمسحه الكاشير. صالحة {validLabel(item.validDays)}.</T>
            </View>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const upIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 6 }] }, animations: { opacity: withTiming(1, { duration: 200 }), transform: [{ translateY: withSpring(0) }] } };
};
