/**
 * شاشة الكاشير (نفس StaffConsole بالموقع): مسح QR بالكاميرا، أو رقم الهاتف، أو كود هدية،
 * ثم ختم/تسليم مكافأة. تشتغل بدون إنترنت للأختام بالرقم وتنرفع لما يرجع.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import * as Crypto from "expo-crypto";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, View, type ViewStyle } from "react-native";
import Animated, { FadeOut, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { CameraIcon, ChartIcon, CheckIcon, GiftIcon, LogoutIcon, PhoneIcon, SparkleIcon, StampIcon, WifiOffIcon } from "@/components/Icons";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { Scanner } from "@/components/Scanner";
import { CountUp, Ring } from "@/components/Stats";
import { T } from "@/components/T";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Alert, Btn, Card, Field, IconBtn, Input, Press, Screen, Segmented, Skel, Spinner, Tag, useToast } from "@/components/ui";
import { api, fmtDate, timeAgo } from "@/lib/api";
import { lookFor } from "@/lib/card-design";
import { GIFT_PREFIX, SOURCE_LABEL, fmtCode } from "@/lib/gift-spec";
import { staffOut } from "@/lib/session";
import type { Summary } from "@/lib/types";
import { useTheme } from "@/theme/theme";

type ActivityRow = {
  id: string; kind: "signup_bonus" | "stamp" | "redeem" | "void" | "campaign_bonus"; at: string; staffName: string | null; customer: string;
  method: string | null; invoiceRef: string | null; flagged: boolean; flagReason: string | null; voided: boolean;
};
type StaffActivity = {
  staff: { name: string; role: "cashier" | "manager"; dailyLimit: number };
  merchant: { name: string; color: string };
  today: { myStamps: number; stamps: number; redeems: number; flagged: number; customers: number };
  recent: ActivityRow[];
};
type GiftInfo = {
  id: string; code: string; title: string; details: string | null; kind: string | null; source: string;
  issuedAt: string; expiresAt: string; redeemedAt: string | null; status: "ready" | "used" | "expired";
  customerName: string | null; customerPhone: string; membershipId: string;
};
type Current = { ticket: string; summary: Summary; isNew: boolean; method: "qr" | "phone"; stamped?: boolean };
type Queued = { offlineId: string; phone: string; invoiceRef: string | null; occurredAt: string };

const QUEUE_KEY = "lp_offline_queue";
const loadQueue = async (): Promise<Queued[]> => {
  try { return JSON.parse((await AsyncStorage.getItem(QUEUE_KEY)) || "[]"); } catch { return []; }
};
const saveQueue = (q: Queued[]) => AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(q));
const vib = (heavy = false) => Platform.OS !== "web" && Haptics.notificationAsync(heavy ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});

const KIND: Record<ActivityRow["kind"], string> = {
  stamp: "ختم",
  redeem: "استلام مكافأة",
  signup_bonus: "انضمام",
  void: "إلغاء",
  campaign_bonus: "هدية حملة",
};

export default function CashierScreen() {
  const [act, setAct] = useState<StaffActivity | null>(null);
  const load = useCallback(async () => {
    const r = await api<StaffActivity>("/api/staff/activity");
    if (r.ok) setAct(r.data);
    else if (r.status === 401 || r.status === 402) staffOut(r.status === 402);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  if (!act) {
    return (
      <Screen>
        <View style={{ flexDirection: "row", justifyContent: "space-between", paddingTop: 18, paddingBottom: 12 }}>
          <View style={{ gap: 6 }}><Skel w={150} h={24} /><Skel w={110} h={14} /></View>
          <Skel w={44} h={44} r={22} />
        </View>
        <Skel h={100} r={22} style={{ marginTop: 14 }} />
        <Skel h={52} r={16} style={{ marginTop: 16 }} />
        <Skel h={220} r={24} style={{ marginTop: 12 }} />
      </Screen>
    );
  }
  return <Console initial={act} reload={load} />;
}

function Console({ initial, reload }: { initial: StaffActivity; reload: () => Promise<void> }) {
  const { c } = useTheme();
  const toast = useToast();
  const [act, setAct] = useState(initial);
  useEffect(() => setAct(initial), [initial]);
  const [mode, setMode] = useState<"qr" | "phone" | "gift">("qr");
  const [scanKey, setScanKey] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [phone, setPhone] = useState("");
  const [current, setCurrent] = useState<Current | null>(null);
  const [gift, setGift] = useState<GiftInfo | null>(null);
  const [giftCode, setGiftCode] = useState("");
  const [invoice, setInvoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [online, setOnline] = useState(true);
  const [queue, setQueue] = useState<Queued[]>([]);
  const [voiding, setVoiding] = useState<{ id: string; reason: string } | null>(null);
  const [success, setSuccess] = useState<null | { text: string; gift: boolean; sub?: string }>(null);
  const [fresh, setFresh] = useState<{ from: number; to: number; gifts: number } | null>(null);
  const manager = act.staff.role === "manager";
  const onlineRef = useRef(true);

  const refresh = useCallback(async () => {
    const r = await api<StaffActivity>("/api/staff/activity");
    if (r.ok) setAct(r.data);
    else if (r.status === 401 || r.status === 402) staffOut(r.status === 402);
  }, []);

  const sync = useCallback(async () => {
    const items = await loadQueue();
    if (items.length === 0 || !onlineRef.current) return;
    const r = await api<{ results: { offlineId: string; ok: boolean; error?: string }[] }>("/api/staff/sync", { items });
    if (!r.ok) return;
    const failed = r.data.results.filter((x) => !x.ok);
    const handled = new Set(r.data.results.map((x) => x.offlineId));
    const rest = (await loadQueue()).filter((x) => !handled.has(x.offlineId));
    await saveQueue(rest);
    setQueue(rest);
    setMsg({
      ok: failed.length === 0,
      text: failed.length === 0
        ? `تم رفع ${r.data.results.length} ختم محفوظ بدون إنترنت`
        : `تم رفع ${r.data.results.length - failed.length}، ورُفض ${failed.length}: ${failed[0].error}`,
    });
    refresh();
  }, [refresh]);

  useEffect(() => {
    loadQueue().then(setQueue);
    const unsub = NetInfo.addEventListener((s) => {
      const on = s.isConnected !== false && s.isInternetReachable !== false;
      const was = onlineRef.current;
      onlineRef.current = on;
      setOnline(on);
      if (on && !was) sync();
    });
    const t = setInterval(() => { sync(); refresh(); }, 30_000);
    sync();
    return () => {
      unsub();
      clearInterval(t);
    };
  }, [sync, refresh]);

  // الكاميرا تطفى لحالها بعد دقيقة بدون مسح حتى ما تستهلك البطارية
  useEffect(() => {
    if (!scanning) return;
    const t = setTimeout(() => setScanning(false), 60_000);
    return () => clearTimeout(t);
  }, [scanning, scanKey]);

  function reset() {
    setCurrent(null);
    setFresh(null);
    setGift(null);
    setGiftCode("");
    setInvoice("");
    setPhone("");
    setScanKey((k) => k + 1);
  }

  async function lookup(payload: { token: string } | { phone: string }) {
    setBusy(true);
    setMsg(null);
    const r = await api<Current>("/api/staff/lookup", payload);
    setBusy(false);
    if (!r.ok) {
      if (r.status === 402) return staffOut(true);
      return setMsg({ ok: false, text: r.error });
    }
    setCurrent(r.data);
    if (r.data.isNew) setMsg({ ok: true, text: "زبون جديد! انضاف للبرنامج مع هدية الانضمام. شجّعه يحمّل التطبيق حتى يشوف بطاقته." });
  }

  async function findGift(code: string) {
    setBusy(true);
    setMsg(null);
    const r = await api<GiftInfo>("/api/staff/gift", { code });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setGift(r.data);
  }

  async function giveGift() {
    if (!gift) return;
    setBusy(true);
    setMsg(null);
    const r = await api<GiftInfo>("/api/staff/gift/redeem", { code: gift.code });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setGift(r.data);
    setSuccess({ text: "تم التسليم", gift: true });
    vib(true);
    setTimeout(() => setSuccess(null), 1300);
    refresh();
  }

  // رمز الهدية يبدي بـ G: وغيره رمز بطاقة
  const onScan = useCallback((text: string) => {
    setScanning(false);
    if (text.startsWith(GIFT_PREFIX)) findGift(text);
    else lookup({ token: text });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function queueOffline() {
    const item: Queued = { offlineId: Crypto.randomUUID(), phone, invoiceRef: invoice.trim() || null, occurredAt: new Date().toISOString() };
    const q = [...(await loadQueue()), item];
    await saveQueue(q);
    setQueue(q);
    setMsg({ ok: true, text: "حُفظ الختم على الجهاز، وراح ينرفع تلقائياً لما يرجع الإنترنت." });
    setPhone("");
    setInvoice("");
  }

  async function stamp() {
    if (!current) return;
    setBusy(true);
    setMsg(null);
    const r = await api<{ summary: Summary; newReward: boolean; bonus: number; completed?: boolean }>("/api/staff/stamp", {
      ticket: current.ticket,
      invoiceRef: invoice.trim() || null,
    });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    const sum = r.data.summary;
    const before = current.summary.stamps;
    const bonusN = r.data.bonus;
    const bonusTxt = bonusN > 0 ? `+${bonusN === 1 ? "ختم" : `${bonusN} أختام`} هدية من العرض 🎁` : undefined;
    if (!r.data.completed && sum.stamps > before) {
      setFresh({ from: before, to: sum.stamps, gifts: Math.min(bonusN, sum.stamps - before - 1) });
      setTimeout(() => setFresh((f) => (f ? { ...f, gifts: 0 } : f)), 6000);
    }
    const prize = r.data.newReward ? sum.rewards[sum.rewards.length - 1]?.text ?? sum.rewardText : null;
    const nextCard = r.data.completed && sum.stageCount > 1 && sum.stage ? sum.stage.name : null;
    setSuccess({ text: prize ? "جائزة جديدة!" : r.data.completed ? "اكتملت البطاقة!" : "تم الختم", gift: r.data.newReward, sub: bonusTxt });
    vib(r.data.newReward);
    setTimeout(() => setSuccess(null), bonusTxt ? 2100 : 1300);
    const extra = r.data.bonus > 0 ? ` + ${r.data.bonus === 1 ? "ختم هدية" : `${r.data.bonus} أختام هدية`} من العرض` : "";
    setMsg({
      ok: true,
      text: (prize ? `🎉 الزبون حصل على: ${prize}${extra}` : `✓ تمت إضافة الختم${extra}`) + (nextCard ? ` · انفتحتله ${nextCard}` : r.data.completed ? " · بدت بطاقة جديدة" : ""),
    });
    setCurrent({ ...current, summary: r.data.summary, stamped: true });
    setInvoice("");
    refresh();
  }

  async function redeem(rewardId: string) {
    if (!current) return;
    setBusy(true);
    setMsg(null);
    const r = await api<{ summary: Summary; rewardText: string }>("/api/staff/redeem", { ticket: current.ticket, rewardId });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setMsg({ ok: true, text: `🎁 تم تسليم: ${r.data.rewardText}` });
    setSuccess({ text: "تم التسليم", gift: true });
    setTimeout(() => setSuccess(null), 1300);
    setCurrent({ ...current, summary: r.data.summary });
    refresh();
  }

  async function doVoid() {
    if (!voiding) return;
    const r = await api("/api/staff/void", { txId: voiding.id, reason: voiding.reason });
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setVoiding(null);
    toast("تم إلغاء الختم وتسجيل السبب");
    refresh();
  }

  async function logout() {
    await api("/api/staff/logout", {});
    staffOut(false);
  }

  const s = current?.summary;

  return (
    <View style={{ flex: 1 }}>
      <Screen sticky={!online || queue.length > 0}>
        {(!online || queue.length > 0) && (
          <View style={{ marginHorizontal: -18, paddingVertical: 8, paddingHorizontal: 18, backgroundColor: c.forest950, zIndex: 25 }}>
            <T size={13} color="#fff" align="center">
              {!online ? `ماكو إنترنت — سجّل الأختام برقم الهاتف وتنرفع بعدين${queue.length ? ` · محفوظ: ${queue.length}` : ""}` : `جاري رفع ${queue.length} ختم محفوظ…`}
            </T>
          </View>
        )}

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingTop: 18, paddingBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 32, height: 32, borderRadius: 11, backgroundColor: act.merchant.color, alignItems: "center", justifyContent: "center" }}>
                <T display w={700} size={15} color={c.gold2} lh={1.2}>{act.merchant.name[0]}</T>
              </View>
              <T display w={700} size={17} lh={1.4} numberOfLines={1} style={{ flexShrink: 1 }}>{act.merchant.name}</T>
            </View>
            <T size={13} tone="ink2">{act.staff.name} · {manager ? "مدير" : "كاشير"}</T>
          </View>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <ThemeToggle />
            <IconBtn label="تعلّم التطبيق" onPress={() => router.push("/cashier/help")}><SparkleIcon size={22} color={c.ink} /></IconBtn>
            {manager && <IconBtn label="لوحة التاجر" onPress={() => router.replace("/manager")}><ChartIcon size={22} color={c.ink} /></IconBtn>}
            <IconBtn label="خروج" onPress={logout}><LogoutIcon size={22} color={c.ink} /></IconBtn>
          </View>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 22, backgroundColor: c.paper, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}`, marginTop: 14 } as ViewStyle}>
          <Ring value={act.today.myStamps} max={act.staff.dailyLimit} size={72} label={`${act.today.myStamps}`} labelSize={20} display />
          <View style={{ flex: 1 }}>
            <T size={13} w={700} numberOfLines={1}>أختامي اليوم</T>
            <T size={13} tone="ink2" numberOfLines={1}>الحد {act.staff.dailyLimit}</T>
          </View>
          <CtStat v={act.today.customers} l="زبون اليوم" />
          <CtStat v={act.today.redeems} l="جائزة انسلمت" />
        </View>

        {msg && (
          <Animated.View key={msg.text} entering={msgIn} exiting={FadeOut} style={{ marginTop: 14 }}>
            <Alert kind={msg.ok ? "ok" : "error"}>{msg.text}</Alert>
          </Animated.View>
        )}

        {gift ? (
          <GiftPanel gift={gift} busy={busy} onGive={giveGift} onBack={reset} />
        ) : !current ? (
          <View style={{ marginTop: 16, gap: 12 }}>
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                ["qr", <SegLabel key="q" icon={(col) => <CameraIcon size={18} color={col} />} on={mode === "qr"}>مسح QR</SegLabel>],
                ["phone", <SegLabel key="p" icon={(col) => <PhoneIcon size={18} color={col} />} on={mode === "phone"}>الرقم</SegLabel>],
                ["gift", <SegLabel key="g" icon={(col) => <GiftIcon size={18} color={col} />} on={mode === "gift"}>كود هدية</SegLabel>],
              ]}
            />

            {mode === "qr" && online && (
              scanning ? (
                <Animated.View key="cam" entering={zoomIn} exiting={FadeOut} style={{ gap: 12 }}>
                  <Scanner key={scanKey} onScan={onScan} />
                  <Btn kind="secondary" onPress={() => setScanning(false)}>إيقاف الكاميرا</Btn>
                </Animated.View>
              ) : (
                <Animated.View key="start" entering={zoomIn}>
                  <Press onPress={() => { setMsg(null); setScanKey((k) => k + 1); setScanning(true); }} scale={0.97}>
                    <Card style={{ alignItems: "center", gap: 10, paddingVertical: 34, paddingHorizontal: 18 }}>
                      <Breathe>
                        <View style={{ width: 84, height: 84, borderRadius: 28, backgroundImage: c.hero, alignItems: "center", justifyContent: "center" } as ViewStyle}>
                          <CameraIcon size={40} color={c.gold2} />
                        </View>
                      </Breathe>
                      <T size={18} w={700} align="center">امسح رمز الزبون أو الهدية</T>
                      <T size={13} tone="ink2" align="center">اضغط حتى تشتغل الكاميرا. تطفى لحالها بعد المسح.</T>
                    </Card>
                  </Press>
                </Animated.View>
              )
            )}
            {mode === "qr" && !online && (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: c.warnBg }}>
                <WifiOffIcon size={20} color={c.warn} />
                <T size={14} color={c.warn} style={{ flex: 1 }}>المسح يحتاج إنترنت. استخدم رقم الهاتف.</T>
              </View>
            )}

            {mode === "gift" && (
              <Card style={{ gap: 12 }}>
                <Field label="كود الهدية (تحت الرمز بموبايل الزبون)">
                  <Input ltr value={giftCode} maxLength={14} autoCapitalize="characters" autoComplete="off" autoCorrect={false}
                    onChangeText={(t) => setGiftCode(t.toUpperCase())} placeholder="A1B2 C3D4 E5" autoFocus
                    style={{ fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: undefined }), letterSpacing: 2 }}
                    onSubmitEditing={() => giftCode.replace(/\s/g, "").length >= 10 && findGift(giftCode)} />
                </Field>
                <Btn loading={busy} disabled={busy || giftCode.replace(/\s/g, "").length < 10} onPress={() => findGift(giftCode)}>اعرض الهدية</Btn>
                <T size={13} tone="ink2">إذا الكاميرا ما تشتغل، اطلب من الزبون يقرالك الكود.</T>
              </Card>
            )}

            {mode === "phone" && (
              <Card style={{ gap: 12 }}>
                <Field label="رقم هاتف الزبون">
                  <Input ltr inputMode="tel" keyboardType="phone-pad" value={phone} onChangeText={setPhone} placeholder="0770 123 4567" autoFocus
                    onSubmitEditing={() => phone.replace(/\D/g, "").length >= 10 && (online ? lookup({ phone }) : queueOffline())} />
                </Field>
                {!online && (
                  <Field label="رقم الفاتورة (اختياري)">
                    <Input ltr value={invoice} onChangeText={setInvoice} />
                  </Field>
                )}
                <Btn loading={busy && online} disabled={busy || phone.replace(/\D/g, "").length < 10} onPress={() => (online ? lookup({ phone }) : queueOffline())}>
                  {online ? "بحث" : "احفظ الختم بدون إنترنت"}
                </Btn>
                <T size={13} tone="ink2">إذا الرقم غير مسجل، ينضاف الزبون تلقائياً للبرنامج.</T>
              </Card>
            )}
          </View>
        ) : (
          <View style={{ marginTop: 16, gap: 12 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View>
                <T w={700}>{s!.customerName || "زبون"}</T>
                <T size={13} tone="ink2" style={{ writingDirection: "ltr", textAlign: "right" }}>{s!.customerPhone}</T>
              </View>
              <Tag>{current.method === "qr" ? "عبر QR" : "عبر رقم الهاتف"}</Tag>
            </View>

            <LoyaltyCard
              name={s!.merchant.name} color={s!.merchant.color} logoText={s!.merchant.logoText}
              stamps={s!.stamps} stampsRequired={s!.stampsRequired} rewardText={s!.rewardText} rewardsCount={s!.rewards.length}
              subtitle={`${s!.stageCount > 1 && s!.stage ? `${s!.stage.name} · ` : ""}آخر ختم: ${timeAgo(s!.lastStampAt)}`}
              look={lookFor(s!.stage, s!.merchant.color, s!.stageCount)}
              fresh={fresh}
            />

            {s!.rewards.map((r) => (
              <View key={r.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: c.paper, borderRadius: 18, padding: 14, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
                <T size={26} lh={1.3}>🎁</T>
                <View style={{ flex: 1 }}>
                  <T w={700}>{r.text}</T>
                  <T size={13} tone="ink2">مكافأة جاهزة</T>
                </View>
                <Btn kind="accent" sm disabled={busy} onPress={() => redeem(r.id)} icon={(col) => <GiftIcon size={18} color={col} />}>تسليم</Btn>
              </View>
            ))}

            {!current.stamped ? (
              <Card style={{ gap: 12 }}>
                <Field label={`رقم الفاتورة ${current.method === "phone" ? "(مطلوب للمراجعة)" : "(اختياري)"}`}>
                  <Input ltr value={invoice} onChangeText={setInvoice} placeholder="مثلاً 10482" />
                </Field>
                <Btn loading={busy} disabled={busy} onPress={stamp} style={{ minHeight: 64 }} icon={(col) => <StampIcon size={24} color={col} />}>
                  <T size={18} w={700} color={c.onCoral}>أضف ختم</T>
                </Btn>
              </Card>
            ) : (
              <Alert kind="ok">تم الختم لهذي الزيارة.</Alert>
            )}
            <Btn kind="secondary" onPress={reset}>زبون جديد</Btn>
          </View>
        )}

        <T display w={700} size={19} lh={1.3} style={{ marginTop: 26, marginBottom: 12 }}>
          {manager ? "عمليات المحل (آخر ٤٨ ساعة)" : "عملياتي"}{manager && act.today.flagged > 0 ? ` · ⚠ ${act.today.flagged} للمراجعة اليوم` : ""}
        </T>
        <View style={{ gap: 10 }}>
          {act.recent.length === 0 && <Tile><T size={13} tone="ink2">ماكو عمليات بعد.</T></Tile>}
          {act.recent.map((r) => (
            <Tile key={r.id}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <T style={{ textDecorationLine: r.voided ? "line-through" : "none" }}>
                    <T w={700}>{KIND[r.kind]}</T> · <T>{"⁦" + r.customer + "⁩"}</T>
                  </T>
                  <T size={13} tone="ink2">
                    {timeAgo(r.at)}
                    {manager && r.staffName ? ` · ${r.staffName}` : ""}
                    {r.method === "phone" ? " · بالرقم" : r.method === "offline" ? " · بدون إنترنت" : ""}
                    {r.invoiceRef ? ` · فاتورة ${r.invoiceRef}` : ""}
                  </T>
                  {r.flagged && <View style={{ marginTop: 4, alignSelf: "flex-start" }}><Tag kind="flag">⚠ {r.flagReason}</Tag></View>}
                  {r.voided && <View style={{ alignSelf: "flex-start" }}><Tag kind="void">ملغي</Tag></View>}
                </View>
                {manager && r.kind === "stamp" && !r.voided && (
                  <Btn kind="ghost" sm onPress={() => setVoiding({ id: r.id, reason: "" })}>إلغاء</Btn>
                )}
              </View>
              {voiding?.id === r.id && (
                <View style={{ gap: 12, marginTop: 10 }}>
                  <Input placeholder="سبب الإلغاء" value={voiding.reason} onChangeText={(t) => setVoiding({ ...voiding, reason: t })} autoFocus />
                  <View style={{ flexDirection: "row", gap: 12 }}>
                    <Btn kind="danger" sm disabled={voiding.reason.trim().length < 3} onPress={doVoid}>تأكيد الإلغاء</Btn>
                    <Btn kind="ghost" sm onPress={() => setVoiding(null)}>تراجع</Btn>
                  </View>
                </View>
              )}
            </Tile>
          ))}
        </View>
      </Screen>

      <Success s={success} onClose={() => setSuccess(null)} />
    </View>
  );
}

function SegLabel({ children, icon, on }: { children: string; icon: (c: string) => React.ReactNode; on: boolean }) {
  const { c } = useTheme();
  const col = on ? c.ink : c.ink2;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, justifyContent: "center" }}>
      {icon(col)}
      <T w={600} color={col}>{children}</T>
    </View>
  );
}

function CtStat({ v, l }: { v: number; l: string }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: "center", paddingLeft: 0, paddingRight: 14, borderRightWidth: 1, borderColor: c.line }}>
      {/* بالموقع الرقم يورث قاعدة ".ct-stat span" فيطلع صغير ورمادي؛ نطابقه */}
      <View style={{ height: 22 * 1.1, justifyContent: "center" }}>
        <T display w={700} size={11} tone="ink2" lh={1.1}><CountUp value={v} /></T>
      </View>
      <T size={11} tone="ink2" numberOfLines={1}>{l}</T>
    </View>
  );
}

function Tile({ children }: { children: React.ReactNode }) {
  const { c } = useTheme();
  return <View style={{ backgroundColor: c.paper, borderRadius: 18, padding: 14, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>{children}</View>;
}

function Breathe({ children }: { children: React.ReactNode }) {
  const s = useSharedValue(1);
  useEffect(() => {
    s.value = withRepeat(withSequence(withTiming(1.06, { duration: 1000 }), withTiming(1, { duration: 1000 })), -1);
  }, [s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

/** شاشة النجاح فوق كل شي: صح أو هدية، ويا سطر الأختام الهدية إذا موجود */
function Success({ s, onClose }: { s: { text: string; gift: boolean; sub?: string } | null; onClose: () => void }) {
  const { c } = useTheme();
  return (
    <Modal transparent visible={!!s} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable onPress={onClose} style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(10, 38, 28, 0.55)", backdropFilter: "blur(3px)" } as ViewStyle}>
        {s && (
          <View style={{ alignItems: "center", gap: 12 }}>
            <Animated.View entering={discIn} style={{ width: 140, height: 140, borderRadius: 70, backgroundColor: c.forest800, alignItems: "center", justifyContent: "center", boxShadow: c.shadowLg } as ViewStyle}>
              {s.gift ? <Animated.View entering={ZoomDelay}><T size={64} lh={1.2}>🎁</T></Animated.View> : <CheckIcon size={70} color={c.gold2} />}
            </Animated.View>
            <Animated.View entering={upDelay(250)}><T display w={700} size={22} color="#fff">{s.text}</T></Animated.View>
            {s.sub && (
              <Animated.View entering={subIn} style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, backgroundColor: c.gold, boxShadow: "0px 10px 24px -10px rgba(230,176,74,.9)" } as ViewStyle}>
                <T size={15} w={700} color="#2b1d07">{s.sub}</T>
              </Animated.View>
            )}
          </View>
        )}
      </Pressable>
    </Modal>
  );
}

/** الكاشير يشوف الهدية قبل ما يسلّمها */
function GiftPanel({ gift, busy, onGive, onBack }: { gift: GiftInfo; busy: boolean; onGive: () => void; onBack: () => void }) {
  const { c } = useTheme();
  const label = { ready: "صالحة للتسليم", used: "انستلمت من قبل", expired: "منتهية" }[gift.status];
  const st = { ready: ["rgba(127,216,176,.18)", "#9be6c4"], used: ["rgba(239,194,106,.2)", "#f3cf86"], expired: ["rgba(255,140,140,.18)", "#ffb3b3"] }[gift.status];
  const rows: [string, React.ReactNode][] = [
    ["الزبون", <T key="a" size={14} w={700}>{gift.customerName || "زبون"} · {"⁦" + gift.customerPhone + "⁩"}</T>],
    [gift.status === "used" ? "انستلمت" : "صالحة لحد", <T key="b" size={14} w={700}>{fmtDate(gift.status === "used" && gift.redeemedAt ? gift.redeemedAt : gift.expiresAt)}</T>],
    ["الكود", <T key="c" size={14} w={700} style={{ writingDirection: "ltr" }}>{fmtCode(gift.code)}</T>],
  ];
  return (
    <Animated.View entering={upDelay(0, 12)} style={{ marginTop: 16, gap: 12 }}>
      <View style={{ borderRadius: 26, overflow: "hidden", backgroundColor: c.paper, boxShadow: `${c.shadow}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
        <View style={{ alignItems: "center", gap: 6, paddingTop: 22, paddingHorizontal: 18, paddingBottom: 20, backgroundImage: c.hero, filter: gift.status === "ready" ? undefined : "saturate(0.35)" } as ViewStyle}>
          <View style={{ paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, backgroundColor: st[0] }}>
            <T size={12.5} w={700} color={st[1]} lh={1.4}>{gift.status === "ready" ? "✓ " : ""}{label}</T>
          </View>
          <View style={{ width: 60, height: 60, borderRadius: 20, backgroundColor: c.gold, alignItems: "center", justifyContent: "center", marginTop: 8 }}>
            <GiftIcon size={28} active color="#2b1d07" />
          </View>
          <T display w={700} size={26} lh={1.3} color="#fff" align="center" style={{ marginTop: 6 }}>{gift.title}</T>
          {gift.details ? <T size={14} lh={1.7} color="rgba(255,255,255,0.85)" align="center">{gift.details}</T> : null}
          <T size={12} color="rgba(255,255,255,0.65)">{SOURCE_LABEL[gift.source] ?? "هدية"}</T>
        </View>
        {rows.map(([k, v]) => (
          <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 13, paddingHorizontal: 16, borderTopWidth: 1, borderColor: c.lineSoft }}>
            <T size={14} tone="ink3">{k}</T>
            {v}
          </View>
        ))}
      </View>
      {gift.status === "ready" ? (
        <Btn kind="accent" loading={busy} disabled={busy} onPress={onGive} style={{ minHeight: 64 }} icon={(col) => <GiftIcon size={22} color={col} />}>
          <T size={18} w={700} color="#2b1d07">سلّم الهدية</T>
        </Btn>
      ) : gift.status === "used" ? (
        <Alert kind="warn">هالهدية انستلمت {gift.redeemedAt ? `يوم ${fmtDate(gift.redeemedAt)}` : "من قبل"}. لا تسلّمها مرة ثانية.</Alert>
      ) : (
        <Alert>انتهت صلاحية هالهدية. ما تنسلّم.</Alert>
      )}
      <Btn kind="secondary" onPress={onBack}>زبون جديد</Btn>
    </Animated.View>
  );
}

/* ---------- حركات ---------- */
const msgIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: -8 }, { scale: 0.98 }] }, animations: { opacity: withTiming(1, { duration: 200 }), transform: [{ translateY: withSpring(0) }, { scale: withSpring(1) }] } };
};
const zoomIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ scale: 0.96 }] }, animations: { opacity: withTiming(1, { duration: 200 }), transform: [{ scale: withSpring(1, { stiffness: 400, damping: 30 }) }] } };
};
const discIn = () => {
  "worklet";
  return {
    initialValues: { transform: [{ scale: 0 }, { rotate: "-60deg" }] },
    animations: { transform: [{ scale: withSequence(withTiming(1.15, { duration: 300 }), withTiming(1, { duration: 200 })) }, { rotate: withTiming("0deg", { duration: 500 }) }] },
  };
};
const ZoomDelay = () => {
  "worklet";
  return { initialValues: { transform: [{ scale: 0 }] }, animations: { transform: [{ scale: withDelay(200, withSpring(1)) }] } };
};
const upDelay = (d: number, dy = 10) => () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: dy }] }, animations: { opacity: withDelay(d, withTiming(1, { duration: 250 })), transform: [{ translateY: withDelay(d, withSpring(0)) }] } };
};
const subIn = () => {
  "worklet";
  const sp = { stiffness: 500, damping: 20 };
  return { initialValues: { opacity: 0, transform: [{ translateY: 10 }, { scale: 0.9 }] }, animations: { opacity: withDelay(500, withTiming(1, { duration: 200 })), transform: [{ translateY: withDelay(500, withSpring(0, sp)) }, { scale: withDelay(500, withSpring(1, sp)) }] } };
};
