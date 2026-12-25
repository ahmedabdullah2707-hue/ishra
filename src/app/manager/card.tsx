/**
 * تصميم البطاقة (نفس CardDesigner بالموقع): مكتبة بطاقات (وحدة تتكرر أو سلسلة مرتبة + مسودات)،
 * ومحرر لكل بطاقة: الأختام، الجوائز (اضغط على ختم أو اسحب الهدية عليه)، والشكل.
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn, FadeOut, LinearTransition, runOnJS, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { DashScreen, dash, useMerchant } from "@/components/DashShell";
import { AlertIcon, ArrowIcon, BulbIcon, CardsIcon, ChevronIcon, GiftIcon, ImageIcon, PaletteIcon, RepeatIcon, StampIcon } from "@/components/Icons";
import { Logo, isImgLogo } from "@/components/Logo";
import { LoyaltyCard, slotAt } from "@/components/LoyaltyCard";
import { PRIZE_ICONS, PrizeIcon, defaultPrizeIcon, type PrizeIconKey } from "@/components/PrizeIcon";
import { StampGlyph } from "@/components/StampGlyph";
import { T } from "@/components/T";
import { Alert, Btn, Card, Chips, Field, Input, Press, Sheet, Skel, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import {
  CARD_H, CARD_W, MAX_LIBRARY, MAX_STAGES, PRESETS, STAMPS, STYLES, THEMES, lookFor, themeOf, toAr,
  type Milestone, type RewardKind, type Stage,
} from "@/lib/card-design";
import { pickAndUpload } from "@/lib/upload";
import { useTheme } from "@/theme/theme";

type Draft = Omit<Stage, "position" | "active"> & { active: boolean; k: string };
type Tab = "stamps" | "prizes" | "look";
type Mode = "one" | "series";
type Merchant = { name: string; color: string; logoText: string | null };
type Data = { merchant: Merchant; signupBonus: number; onFinish: "loop" | "repeat_last"; stages: Stage[] };

const ORD = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
const QUICK: { label: string; kind: RewardKind; icon: PrizeIconKey }[] = [
  { label: "وجبة مجانية", kind: "free_item", icon: "burger" },
  { label: "خدمة مجانية", kind: "free_item", icon: "gift" },
  { label: "مشروب مجاني", kind: "free_item", icon: "drink" },
  { label: "حلو مجاني", kind: "free_item", icon: "cake" },
  { label: "قهوة مجانية", kind: "free_item", icon: "coffee" },
  { label: "خصم 10%", kind: "discount", icon: "percent" },
  { label: "خصم 25%", kind: "discount", icon: "percent" },
  { label: "هدية", kind: "gift", icon: "gift" },
];
let seq = 0;
const newKey = () => `c${++seq}`;
const strip = (s: Stage): Draft => ({
  k: newKey(), name: s.name, stampsRequired: s.stampsRequired, template: s.template, imageId: s.imageId,
  rewards: s.rewards, style: s.style ?? "classic", stamp: s.stamp ?? "stamp", active: s.active ?? true,
});
const arrange = (list: Draft[]) => [...list.filter((x) => x.active), ...list.filter((x) => !x.active)];
const guessKind = (t: string): RewardKind => (/خصم|٪|%/.test(t) ? "discount" : /هدية/.test(t) ? "gift" : "free_item");

export default function CardPage() {
  const [d, setD] = useState<Data | null>(null);
  const [key, setKey] = useState(0);
  const load = useCallback(async () => {
    const r = await dash<Data>("card");
    if (r.ok) { setD(r.data); setKey((k) => k + 1); }
  }, []);
  useFocusEffect(useCallback(() => { if (!d) load(); }, [d, load]));
  if (!d) return <DashScreen title="تصميم البطاقة"><View style={{ gap: 14 }}><Skel h={300} r={24} /><Skel h={200} r={24} /></View></DashScreen>;
  return <CardDesigner key={key} data={d} onSaved={load} />;
}

function CardDesigner({ data, onSaved }: { data: Data; onSaved: () => void }) {
  const { c, mode: theme } = useTheme();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { reload: reloadMerchant } = useMerchant();
  const merchant = data.merchant;
  const [start] = useState(() => arrange(data.stages.map(strip)));
  const [stages, setStages] = useState<Draft[]>(start);
  const [view, setView] = useState<"list" | "edit">("list");
  const [menu, setMenu] = useState(false);
  const [mode, setMode] = useState<Mode>(() => (data.stages.filter((x) => x.active ?? true).length > 1 ? "series" : "one"));
  const [onFinish, setOnFinish] = useState(data.onFinish);
  const [bonus, setBonus] = useState(data.signupBonus);
  const [sel, setSel] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [more, setMore] = useState(false);
  const [withStamps, setWithStamps] = useState(false);
  const [tab, setTab] = useState<Tab>("stamps");
  const [tip, setTip] = useState<"bonus" | "long" | null>(null);
  const [hot, setHot] = useState<number | null>(null);
  const [edit, setEdit] = useState<{ at: number; title: string; kind: RewardKind; icon: string; exists: boolean } | null>(null);
  const [logoText, setLogoText] = useState(merchant.logoText);
  const [logoBusy, setLogoBusy] = useState(false);
  const saved = useRef(JSON.stringify({ s: start, o: data.onFinish, b: data.signupBonus }));

  const st = stages[sel] ?? stages[0];
  const seqLen = stages.filter((x) => x.active).length;
  const drafts = stages.length - seqLen;
  const dirty = JSON.stringify({ s: stages, o: onFinish, b: bonus }) !== saved.current;
  const look = lookFor({ ...st, position: st.active ? sel + 1 : 1 }, merchant.color, st.active ? seqLen : 1);
  const presetOn = PRESETS.find((p) => !st.imageId && p.style === st.style && p.template === st.template && p.stamp === st.stamp)?.key;

  const update = (patch: Partial<Draft>) => setStages((all) => all.map((s, i) => (i === sel ? { ...s, ...patch } : s)));
  const setRewards = (rewards: Milestone[]) => update({ rewards: [...rewards].sort((a, b) => a.at - b.at) });

  const problem = useMemo(() => {
    for (const [i, s] of stages.entries()) {
      if (s.rewards.length === 0) return { i, msg: `«${s.name}» ما بيها جائزة. اضغط على أي ختم وضيف جائزة.` };
      if (i === 0 && bonus > 0 && s.rewards[0].at <= bonus)
        return { i, msg: `أول جائزة لازم تكون بعد الختم ${toAr(bonus)}، لأن الزبون ياخذه هدية أول ما ينضم. قلّل أختام الهدية أو أخّر الجائزة.` };
    }
    return null;
  }, [stages, bonus]);

  function openSlot(n: number) {
    const r = st.rewards.find((x) => x.at === n);
    setEdit(r ? { at: n, title: r.title, kind: r.kind, icon: r.icon ?? defaultPrizeIcon(r.kind), exists: true } : { at: n, title: "", kind: "free_item", icon: "gift", exists: false });
  }
  function saveReward() {
    if (!edit) return;
    const title = edit.title.trim();
    if (title.length < 2) return toast("اكتب اسم الجائزة", "error");
    setRewards([...st.rewards.filter((r) => r.at !== edit.at), { at: edit.at, title, kind: edit.kind, icon: edit.icon }]);
    setEdit(null);
  }
  function deleteReward() {
    if (!edit) return;
    setRewards(st.rewards.filter((r) => r.at !== edit.at));
    setEdit(null);
  }
  function setCount(n: number) {
    n = Math.max(3, Math.min(40, n));
    const old = st.stampsRequired;
    let rewards = st.rewards.map((r) => (r.at === old ? { ...r, at: n } : r));
    const dropped = rewards.filter((r) => r.at > n);
    rewards = rewards.filter((r) => r.at <= n);
    if (dropped.length) toast(`انشالت ${dropped.length === 1 ? "جائزة" : "جوائز"} لأن مكانها صار برّه البطاقة`, "info");
    update({ stampsRequired: n, rewards });
  }

  async function onLogo(remove = false) {
    setLogoBusy(true);
    try {
      const id = remove ? null : (await pickAndUpload(256, 256))?.id ?? null;
      if (!remove && !id) return;
      const r = await api("/api/dashboard/logo", { id });
      if (!r.ok) throw new Error(r.error);
      setLogoText(id ? `img:${id}` : null);
      toast(id ? "انحفظ الشعار وصار على البطاقة" : "انشال الشعار", "ok");
      reloadMerchant();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setLogoBusy(false);
    }
  }
  async function onFile() {
    setUploading(true);
    try {
      const r = await pickAndUpload(CARD_W, CARD_H);
      if (!r) return;
      update({ imageId: r.id });
      if (r.warn) toast(r.warn, "info");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setUploading(false);
    }
  }

  function commit(next: Draft[], focus?: Draft) {
    const list = arrange(next);
    setStages(list);
    if (focus) setSel(Math.max(0, list.indexOf(focus)));
    return list;
  }
  const open = (i: number) => {
    setSel(i);
    setTab("stamps");
    setView("edit");
  };
  function newCard(use = false) {
    if (stages.length >= MAX_LIBRARY) return toast(`توصل لـ ${toAr(MAX_LIBRARY)} بطاقات. احذف وحدة ما تحتاجها`, "error");
    if (use && seqLen >= MAX_STAGES) use = false;
    const base = stages[sel] ?? stages[0];
    const p = PRESETS[(PRESETS.findIndex((x) => x.template === base.template && x.style === base.style) + 1) % PRESETS.length];
    const used = new Set(stages.map((x) => x.name));
    const name = `البطاقة ${ORD.find((o) => !used.has(`البطاقة ${o}`)) ?? toAr(stages.length + 1)}`;
    const card: Draft = { ...base, k: newKey(), name, template: p.template, style: p.style, stamp: p.stamp, imageId: null, rewards: base.rewards.map((r) => ({ ...r })), active: use };
    if (use) setMode("series");
    const list = commit([...stages, card], card);
    open(list.indexOf(card));
  }
  function duplicate() {
    if (stages.length >= MAX_LIBRARY) return toast(`توصل لـ ${toAr(MAX_LIBRARY)} بطاقات. احذف وحدة ما تحتاجها`, "error");
    const card: Draft = { ...st, k: newKey(), name: `${st.name} (نسخة)`.slice(0, 30), rewards: st.rewards.map((r) => ({ ...r })), active: false };
    commit([...stages, card], card);
    setMenu(false);
    toast("انعملت نسخة وانحفظت مع المسودات", "info");
  }
  function remove() {
    if (st.active && seqLen <= 1) return toast("هاي البطاقة الوحيدة المستعملة. استعمل غيرها أول", "error");
    setStages(stages.filter((_, j) => j !== sel));
    setSel(0);
    setMenu(false);
    setView("list");
  }
  function makeOnly(i: number) {
    const card = { ...stages[i], active: true };
    commit(stages.map((x, j) => (j === i ? card : { ...x, active: false })), card);
  }
  function switchMode(m: Mode) {
    if (m === mode) return;
    if (m === "one" && seqLen > 1) {
      makeOnly(0);
      toast("باقي بطاقات السلسلة رجعت للمسودات، ما انحذفت", "info");
    }
    setMode(m);
  }
  function toggleAt(i: number) {
    const x = stages[i];
    if (x.active && seqLen <= 1) return;
    if (!x.active && seqLen >= MAX_STAGES) return toast(`السلسلة توصل لـ ${toAr(MAX_STAGES)} بطاقات بس`, "error");
    const card = { ...x, active: !x.active };
    commit(stages.map((y, j) => (j === i ? card : y)), card);
  }
  /** نقل بطاقة بالسلسلة من مكان لمكان (السحب) */
  function moveActive(from: number, to: number) {
    if (from === to) return;
    const act = stages.slice(0, seqLen);
    const [x] = act.splice(from, 1);
    act.splice(to, 0, x);
    const cur = stages[sel];
    const next = [...act, ...stages.slice(seqLen)];
    setStages(next);
    setSel(Math.max(0, next.indexOf(cur)));
  }

  async function save() {
    if (problem) {
      setSel(problem.i);
      setTab("prizes");
      setView("edit");
      return toast(problem.msg, "error");
    }
    setSaving(true);
    const r = await api("/api/dashboard/card", { stages, onFinish, signupBonus: bonus }, "PATCH");
    setSaving(false);
    if (!r.ok) return toast(r.error, "error");
    saved.current = JSON.stringify({ s: stages, o: onFinish, b: bonus });
    toast("انحفظت. الزبائن يشوفون البطاقة الجديدة هسه", "ok");
    onSaved();
  }

  const previewStamps = withStamps ? Math.max(1, Math.round(st.stampsRequired * 0.4)) : 0;
  const firstPrize = stages[0].rewards[0]?.at ?? stages[0].stampsRequired;
  const nextFree = Array.from({ length: st.stampsRequired }, (_, i) => i + 1).reverse().find((n) => !st.rewards.some((r) => r.at === n) && !(sel === 0 && n <= bonus));
  const TABS: [Tab, string, (col: string) => React.ReactNode][] = [
    ["stamps", "الأختام", (col) => <StampIcon size={20} color={col} />],
    ["prizes", "الجوائز", (col) => <GiftIcon size={20} color={col} />],
    ["look", "الشكل", (col) => <PaletteIcon size={20} color={col} />],
  ];
  const rowBg = theme === "dark" ? c.cream2 : c.cream;

  return (
    <DashScreen
      title="تصميم البطاقة"
      back={["/manager/more", "رجوع"]}
      top={`${view}-${sel}`}
      bottom={dirty ? 200 : 120}
      footer={dirty ? (
        <Animated.View entering={barIn} exiting={FadeOut} style={{
          position: "absolute", left: 16, right: 16, bottom: 100 + insets.bottom, zIndex: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12,
          paddingVertical: 10, paddingEnd: 10, paddingStart: 18, borderRadius: 20, backgroundImage: c.hero, boxShadow: "0px 20px 40px -18px rgba(0,0,0,.6)",
        } as ViewStyle}>
          <T size={13} color="#fff" numberOfLines={1}>عندك تغييرات ما انحفظت</T>
          <Btn loading={saving} disabled={saving} onPress={save} style={{ flex: 1 }}>احفظ</Btn>
        </Animated.View>
      ) : undefined}
    >
      {view === "list" ? (
        <Animated.View key="list" entering={slideIn(-16)} style={{ gap: 14 }}>
          <Card style={{ gap: 12, padding: 14 }}>
            <Seg2 value={mode} onChange={switchMode} options={[["one", "بطاقة وحدة تتكرر", (col) => <RepeatIcon size={18} color={col} />], ["series", "سلسلة بطاقات", (col) => <CardsIcon size={18} color={col} />]]} />
            <T size={13} tone="ink2" lh={1.7} style={{ marginTop: -2, marginHorizontal: 2 }}>{mode === "one" ? "الزبون يجمع نفس البطاقة، ولما يكملها تبدي من جديد." : "لما الزبون يكمل بطاقة، تنفتحله اللي بعدها بالترتيب."}</T>

            <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8, paddingHorizontal: 2 }}>
              <T size={15} w={700}>{mode === "one" ? "البطاقة اللي يشوفها الزبون" : "ترتيب السلسلة"}</T>
              {mode === "series" && seqLen > 1 && (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <T size={12} tone="ink3">اسحب من</T><Grip color={c.ink3} /><T size={12} tone="ink3">حتى ترتّب</T>
                </View>
              )}
            </View>
            <ReorderList
              items={stages.slice(0, seqLen)}
              drag={mode === "series" && seqLen > 1}
              onMove={moveActive}
              render={(x, i) => (
                <LibRow x={x} num={mode === "series" ? i + 1 : null} bad={problem?.i === i} merchant={merchant} logoText={logoText} onOpen={() => open(i)} bg={rowBg} />
              )}
            />
            {mode === "series" && seqLen === 1 && (
              <View style={{ padding: 14, borderRadius: 14, backgroundColor: c.cream2 }}>
                <T size={13} tone="ink2" lh={1.7} align="center">
                  السلسلة بيها بطاقة وحدة. ضيفلها مسودة من تحت، أو سوّ <T size={13} color={c.brandText} style={{ textDecorationLine: "underline" }} onPress={() => newCard(true)}>بطاقة جديدة للسلسلة</T>.
                </T>
              </View>
            )}
            {mode === "series" && seqLen > 1 && (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.cream2 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <RepeatIcon size={16} color={c.ink2} />
                  <T size={13} w={700} tone="ink2">بعد آخر بطاقة</T>
                </View>
                <Chips value={onFinish} onChange={setOnFinish} options={[["loop", "يرجع للأولى"], ["repeat_last", "تتكرر الأخيرة"]]} />
              </View>
            )}
          </Card>

          <Card style={{ gap: 12, padding: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8, paddingHorizontal: 2 }}>
              <T size={15} w={700}>المسودات</T>
              <T size={12} tone="ink3">جاهزة وما يشوفها الزبون</T>
            </View>
            {drafts === 0 ? (
              <View style={{ padding: 14, borderRadius: 14, backgroundColor: c.cream2 }}>
                <T size={13} tone="ink2" lh={1.7} align="center">ماكو مسودات. سوّ بطاقة وجهّزها على راحتك، وتستعملها وكت ما تريد.</T>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {stages.slice(seqLen).map((x, j) => {
                  const i = seqLen + j;
                  const dis = mode !== "one" && seqLen >= MAX_STAGES;
                  return (
                    <LibRow key={x.k} x={x} bad={problem?.i === i} merchant={merchant} logoText={logoText} onOpen={() => open(i)} bg={rowBg}
                      action={
                        <Press disabled={dis} onPress={() => (mode === "one" ? makeOnly(i) : toggleAt(i))} scale={0.95} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: c.coralSoft, opacity: dis ? 0.45 : 1 }}>
                          <T size={12.5} w={700} color={c.coral2} lh={1.4}>{mode === "one" ? "استعملها" : "+ للسلسلة"}</T>
                        </Press>
                      }
                    />
                  );
                })}
              </View>
            )}
            {stages.length < MAX_LIBRARY && (
              <Press onPress={() => newCard()} scale={0.97} style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 13, borderWidth: 1.5, borderStyle: "dashed", borderColor: c.coral, borderRadius: 14 }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.coral, alignItems: "center", justifyContent: "center" }}>
                  <T size={16} lh={1.1} color={c.onCoral}>+</T>
                </View>
                <T size={14} w={700} color={c.coral2}>بطاقة جديدة</T>
              </Press>
            )}
          </Card>
        </Animated.View>
      ) : (
        <Animated.View key="edit" entering={slideIn(16)} style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Press onPress={() => setView("list")} scale={0.95} style={{ flexDirection: "row", alignItems: "center", gap: 4, height: 40, paddingEnd: 12, paddingStart: 14, borderRadius: 999, backgroundColor: c.paper, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
              <ArrowIcon back size={18} color={c.ink} />
              <T size={13.5} w={700}>البطاقات</T>
            </Press>
            <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
              <T size={16} w={700} numberOfLines={1}>{st.name}</T>
              <T size={12} w={600} color={st.active ? (c.coral2) : c.ink3}>
                {!st.active ? "مسودة" : mode === "series" && seqLen > 1 ? `${toAr(sel + 1)} من ${toAr(seqLen)} بالسلسلة` : "يشوفها الزبون"}
              </T>
            </View>
            <Press onPress={() => setMenu(true)} accessibilityLabel="خيارات البطاقة" scale={0.9} style={{ width: 40, height: 40, borderRadius: 20, flexDirection: "row", gap: 3, alignItems: "center", justifyContent: "center", backgroundColor: c.paper, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
              {[0, 1, 2].map((k) => <View key={k} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: c.ink2 }} />)}
            </Press>
          </View>

          {/* المعاينة: البطاقة نفسها هي المحرر */}
          <View style={{ gap: 10 }}>
            <Animated.View key={`${sel}-${st.style}-${st.template}-${st.imageId}-${st.stamp}`} entering={tiltIn}>
              <LoyaltyCard
                name={merchant.name} color={merchant.color} logoText={logoText}
                stamps={previewStamps} stampsRequired={st.stampsRequired} rewardText={st.rewards[0]?.title || "الجائزة"} rewardsCount={0}
                look={look} compact onSlot={openSlot} hotSlot={hot}
              />
            </Animated.View>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 4 }}>
              <T size={13} tone="ink2" style={{ flex: 1 }}>اضغط على أي ختم حتى تحط عليه جائزة</T>
              <Press onPress={() => setWithStamps(!withStamps)} scale={0.95} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, backgroundColor: withStamps ? c.brandTint : c.cream2 }}>
                <T size={13} w={600} color={withStamps ? c.brandText : c.ink2} lh={1.4}>{withStamps ? "✓ بأختام" : "شوفها بأختام"}</T>
              </Press>
            </View>
          </View>

          {/* أقسام التعديل */}
          <SegTabs value={tab} onChange={setTab} options={TABS} dot={problem ? "prizes" : null} />

          <Animated.View key={tab} entering={panelIn} style={{ gap: 12 }}>
            {tab === "stamps" && (
              <>
                <Card style={{ gap: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <T size={16} w={700}>كم ختم بالبطاقة؟</T>
                    {st.stampsRequired > 8 && <InfoBtn warn on={tip === "long"} onPress={() => setTip(tip === "long" ? null : "long")} icon={(col) => <AlertIcon size={18} color={col} />} />}
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 22 }}>
                    <StepBtn label="−" disabled={st.stampsRequired <= 3} onPress={() => setCount(st.stampsRequired - 1)} />
                    <Animated.View key={st.stampsRequired} entering={dropIn} style={{ minWidth: 70 }}>
                      <T display w={700} size={44} align="center" lh={1.3}>{toAr(st.stampsRequired)}</T>
                    </Animated.View>
                    <StepBtn label="+" disabled={st.stampsRequired >= 40} onPress={() => setCount(st.stampsRequired + 1)} />
                  </View>
                  <View style={{ alignItems: "center" }}>
                    <Chips value={[6, 8, 10, 12].includes(st.stampsRequired) ? st.stampsRequired : null} onChange={setCount} options={[6, 8, 10, 12].map((n) => [n, toAr(n)] as [number, string])} />
                  </View>
                  {st.stampsRequired > 8 && tip === "long" && (
                    <Note>
                      <T size={14} lh={1.7}>الطريق صار طويل على الزبون. جرّب تسوي بطاقة جديدة تنفتحله بعد ما يكمل هاي، حتى يبقى متحمس.</T>
                      {seqLen < MAX_STAGES && stages.length < MAX_LIBRARY && (
                        <T size={14} w={700} color={c.amber} style={{ textDecorationLine: "underline" }} onPress={() => { newCard(true); setTip(null); }}>سوّ بطاقة جديدة بعدها</T>
                      )}
                    </Note>
                  )}
                </Card>
                {sel === 0 && (
                  <Card style={{ gap: 12 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                      <T size={16} w={700}>أختام هدية للزبون الجديد</T>
                      <InfoBtn on={tip === "bonus"} onPress={() => setTip(tip === "bonus" ? null : "bonus")} icon={(col) => <BulbIcon size={18} color={col} />} />
                    </View>
                    {tip === "bonus" && (
                      <Note>
                        <T size={14} lh={1.7}>الزبون اللي يبدي وبطاقته بيها ختم جاهز يحس إنه قطع شوط، فيرجعلك أسرع ويكمل البطاقة.</T>
                        <T size={14} lh={1.7}>بتجربة مشهورة على بطاقات الولاء، اللي بدوا بختمين هدية كمّلوا بطاقاتهم تقريباً ضعف اللي بدوا من الصفر. ننصحك بختم أو ختمين.</T>
                      </Note>
                    )}
                    <Chips
                      value={bonus} onChange={setBonus}
                      disabled={(n) => n > 0 && (n >= stages[0].stampsRequired || n >= firstPrize)}
                      options={[0, 1, 2, 3].map((n) => [n, n === 0 ? "بدون" : n === 1 ? "ختم واحد" : n === 2 ? "ختمين" : `${toAr(n)} أختام`] as [number, string])}
                    />
                  </Card>
                )}
              </>
            )}

            {tab === "prizes" && (
              <Card style={{ gap: 12 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <T size={16} w={700}>جوائز البطاقة</T>
                  <DragGift onHover={setHot} onDrop={(n) => { setHot(null); if (n) openSlot(n); }} />
                </View>
                {st.rewards.length === 0 ? (
                  <T size={13} tone="ink2">ماكو جوائز بعد. اضغط على أي ختم بالبطاقة، أو اضغط «ضيف جائزة».</T>
                ) : (
                  <View style={{ gap: 8 }}>
                    {st.rewards.map((r) => (
                      <Animated.View key={r.at} layout={LinearTransition}>
                        <Press onPress={() => openSlot(r.at)} scale={0.98} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.cream2 }}>
                          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.gold2, alignItems: "center", justifyContent: "center" }}>
                            <PrizeIcon icon={r.icon ?? defaultPrizeIcon(r.kind)} size={17} color="#3b2a06" />
                          </View>
                          <T style={{ flex: 1 }}>{r.title} <T size={13} tone="ink2">· الختم {toAr(r.at)}</T></T>
                          <T size={13} tone="ink2">تعديل</T>
                        </Press>
                      </Animated.View>
                    ))}
                  </View>
                )}
                {nextFree && st.rewards.length < 5 && <Btn kind="secondary" sm onPress={() => openSlot(nextFree)}>+ ضيف جائزة</Btn>}
                {problem && problem.i === sel && <Alert>{problem.msg}</Alert>}
              </Card>
            )}

            {tab === "look" && (
              <Card style={{ gap: 12 }}>
                <T size={16} w={700}>اختار شكل جاهز</T>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingTop: 4, paddingHorizontal: 2, paddingBottom: 10 }} style={{ marginHorizontal: -2 }}>
                  {PRESETS.map((p) => {
                    const on = presetOn === p.key;
                    return (
                      <Pressable key={p.key} onPress={() => update({ style: p.style, template: p.template, stamp: p.stamp, imageId: null })} style={{ width: 168, gap: 6, alignItems: "center" }}>
                        <View style={{ width: 168, height: 106, borderRadius: 16, overflow: "hidden", boxShadow: `0px 0px 0px ${on ? 3 : 1.5}px ${on ? c.forest700 : c.line}`, transform: [{ translateY: on ? -3 : 0 }] } as ViewStyle}>
                          <Mini w={336} scale={0.5}>
                            <LoyaltyCard name={merchant.name} color={merchant.color} logoText={logoText} stamps={3} stampsRequired={8} rewardText="" rewardsCount={0} compact
                              look={lookFor({ ...st, position: 1, style: p.style, template: p.template, stamp: p.stamp, imageId: null, stampsRequired: 8, rewards: [{ at: 8, title: "", kind: "gift" }] }, merchant.color, 1)} />
                          </Mini>
                        </View>
                        <T size={13} w={on ? 700 : 400} color={on ? c.brandText : c.ink2}>{p.name}</T>
                      </Pressable>
                    );
                  })}
                  <Pressable onPress={onFile} disabled={uploading} style={{ width: 168, gap: 6, alignItems: "center" }}>
                    <View style={{ width: 168, height: 106, borderRadius: 16, alignItems: "center", justifyContent: "center", gap: 4, backgroundColor: c.cream2, borderWidth: 2, borderStyle: "dashed", borderColor: st.imageId ? c.forest700 : c.line }}>
                      {uploading ? <T tone="ink3">يرفع…</T> : <ImageIcon size={26} color={c.ink3} />}
                      <T size={13} tone="ink3">{CARD_W}×{CARD_H}</T>
                    </View>
                    <T size={13} w={st.imageId ? 700 : 400} color={st.imageId ? c.brandText : c.ink2}>{st.imageId ? "غيّر تصميمك" : "ارفع تصميمك"}</T>
                  </Pressable>
                </ScrollView>

                <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", padding: 12, borderRadius: 18, backgroundColor: c.cream2 }}>
                  <Press onPress={() => onLogo()} disabled={logoBusy} scale={0.96} style={{ width: 68, height: 68, borderRadius: 20, overflow: "hidden", backgroundColor: merchant.color, alignItems: "center", justifyContent: "center", boxShadow: c.shadowSm } as ViewStyle}>
                    <Logo text={logoText} name={merchant.name} size={30} />
                    <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: 4, paddingBottom: 6, backgroundColor: "rgba(0,0,0,.45)" }}>
                      <T size={11} color="#fff" align="center" lh={1.4}>{logoBusy ? "…" : isImgLogo(logoText) ? "غيّر" : "ارفع"}</T>
                    </View>
                  </Press>
                  <View style={{ flex: 1 }}>
                    <T size={13} w={700}>شعار محلك</T>
                    <T size={13} tone="ink2">يطلع على البطاقة، وتگدر تخلي الأختام بشكله.</T>
                    <View style={{ flexDirection: "row", gap: 12, marginTop: 6, flexWrap: "wrap" }}>
                      {isImgLogo(logoText) && st.stamp !== "logo" && <T size={13} color={c.brandText} style={{ textDecorationLine: "underline" }} onPress={() => update({ stamp: "logo" })}>خلي الأختام بشكل الشعار</T>}
                      {isImgLogo(logoText) && <T size={13} tone="ink2" style={{ textDecorationLine: "underline" }} onPress={() => onLogo(true)}>شيل الشعار</T>}
                    </View>
                  </View>
                </View>

                <T size={13} color={c.brandText} style={{ textDecorationLine: "underline", alignSelf: "flex-start" }} onPress={() => setMore(!more)}>{more ? "إخفاء" : "تخصيص أكثر: اللون، شكل الختم…"}</T>
                {more && (
                  <Animated.View entering={FadeIn} style={{ gap: 12 }}>
                    <Field label="اللون">
                      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                        {THEMES.map((t) => {
                          const on = st.template === t.key && !st.imageId;
                          return (
                            <Press key={t.key} accessibilityLabel={t.name} onPress={() => update({ template: t.key, imageId: null })} scale={0.9} style={{
                              width: 38, height: 38, borderRadius: 19, borderWidth: 3, borderColor: c.paper, backgroundImage: themeOf(t.key, merchant.color).bg.startsWith("linear") ? themeOf(t.key, merchant.color).bg : undefined,
                              backgroundColor: themeOf(t.key, merchant.color).bg.startsWith("linear") ? undefined : themeOf(t.key, merchant.color).bg,
                              boxShadow: `0px 0px 0px ${on ? 2.5 : 1.5}px ${on ? c.ink : c.line}`, transform: [{ scale: on ? 1.08 : 1 }],
                            } as ViewStyle} />
                          );
                        })}
                      </View>
                    </Field>
                    <Field label="شكل الختم">
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                        {STAMPS.map((x) => {
                          const on = st.stamp === x.key;
                          const col = on ? c.onCoral : c.ink2;
                          return (
                            <Press key={x.key} onPress={() => update({ stamp: x.key })} style={{ flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13, backgroundColor: on ? c.coral : c.paper, boxShadow: on ? undefined : `inset 0px 0px 0px 1.5px ${c.line}` } as ViewStyle}>
                              <StampGlyph kind={x.key} size={16} color={col} logoText={logoText} name={merchant.name} />
                              <T size={13} w={on ? 600 : 400} color={col} lh={1.5}>{x.name}</T>
                            </Press>
                          );
                        })}
                      </View>
                    </Field>
                    <Field label="شكل البطاقة">
                      <Chips value={st.style} onChange={(v) => update({ style: v })} options={STYLES.map((x) => [x.key, x.name] as [typeof x.key, string])} />
                    </Field>
                  </Animated.View>
                )}
              </Card>
            )}
          </Animated.View>
        </Animated.View>
      )}

      <Sheet open={menu} onClose={() => setMenu(false)} title="خيارات البطاقة">
        <View style={{ gap: 14 }}>
          <Field label="اسم البطاقة"><Input maxLength={30} value={st.name} onChangeText={(v) => update({ name: v })} /></Field>
          <View style={{ gap: 2, borderRadius: 16, overflow: "hidden", backgroundColor: c.lineSoft }}>
            {mode === "one" && !st.active && (
              <Opt icon={(col) => <RepeatIcon size={18} color={col} />} onPress={() => { makeOnly(sel); setMenu(false); }}>استعملها بدال «{stages[0].name}»</Opt>
            )}
            {mode === "series" && (
              <Opt icon={(col) => <CardsIcon size={18} color={col} />} disabled={st.active ? seqLen <= 1 : seqLen >= MAX_STAGES} onPress={() => { toggleAt(sel); setMenu(false); }}>
                {st.active ? "رجّعها للمسودات" : "ضيفها للسلسلة"}
              </Opt>
            )}
            <Opt icon={(col) => <LayersGlyph color={col} />} disabled={stages.length >= MAX_LIBRARY} onPress={duplicate}>سوّ منها نسخة</Opt>
            <Opt danger icon={(col) => <TrashGlyph color={col} />} disabled={st.active && seqLen <= 1} onPress={remove}>احذف البطاقة</Opt>
          </View>
          {st.active && seqLen <= 1 && <T size={13} tone="ink2">ما تگدر تحذف البطاقة الوحيدة اللي يشوفها الزبون.</T>}
        </View>
      </Sheet>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title="الجائزة">
        {edit && (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ width: 36, height: 36, borderRadius: 14, backgroundColor: c.amberBg, alignItems: "center", justifyContent: "center" }}><GiftIcon size={18} color={c.amber} /></View>
              <T display w={700} size={19} lh={1.3}>الجائزة بالختم {toAr(edit.at)}</T>
            </View>
            {sel === 0 && edit.at <= bonus && <Alert kind="warn">الزبون ياخذ أول {toAr(bonus)} ختم هدية لما ينضم، فهاي الجائزة تضيع عليه. اختار ختم بعده.</Alert>}
            <Chips value={QUICK.find((q) => q.label === edit.title)?.label ?? null} onChange={(l) => { const q = QUICK.find((x) => x.label === l)!; setEdit({ ...edit, title: q.label, kind: q.kind, icon: q.icon }); }} options={QUICK.map((q) => [q.label, q.label] as [string, string])} />
            <Field label="الأيقونة على البطاقة">
              <IconGrid value={edit.icon} onChange={(k) => setEdit({ ...edit, icon: k })} />
            </Field>
            <Input maxLength={50} value={edit.title} placeholder="أو اكتب الجائزة: مثلاً قهوة مجانية" onChangeText={(v) => setEdit({ ...edit, title: v, kind: guessKind(v) })} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Btn onPress={saveReward} disabled={sel === 0 && edit.at <= bonus} style={{ flex: 1 }}>تم</Btn>
              {edit.exists && <Btn kind="ghost" full={false} onPress={deleteReward}><T w={700} color={c.danger}>احذف</T></Btn>}
            </View>
          </View>
        )}
      </Sheet>
    </DashScreen>
  );
}

/* ---------------- قطع صغيرة ---------------- */

/** بطاقة مصغرة: نفس البطاقة بعرض ثابت ومصغرة من الزاوية اليمنى */
function Mini({ w, scale, children }: { w: number; scale: number; children: React.ReactNode }) {
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, start: 0, width: w, transform: [{ scale }], transformOrigin: "top right" } as ViewStyle}>
      {children}
    </View>
  );
}

function LibRow({ x, merchant, logoText, onOpen, num, bad, action, bg, grip }: {
  x: Draft; merchant: Merchant; logoText: string | null; onOpen: () => void; num?: number | null; bad?: boolean; action?: React.ReactNode; bg: string; grip?: React.ReactNode;
}) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, padding: 8, borderRadius: 16, backgroundColor: bg, boxShadow: `0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
      {grip}
      <Pressable onPress={onOpen} style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 84, height: 53, borderRadius: 10, overflow: "hidden", boxShadow: "0px 0px 0px 1px rgba(0,0,0,.08), 0px 4px 10px -6px rgba(0,0,0,.4)" } as ViewStyle}>
          <Mini w={336} scale={0.25}>
            <LoyaltyCard name={merchant.name} color={merchant.color} logoText={logoText} stamps={0} stampsRequired={x.stampsRequired} rewardText="" rewardsCount={0} compact look={{ ...lookFor({ ...x, position: 1 }, merchant.color, 1), stageLabel: null }} />
          </Mini>
          {num != null && (
            <View style={{ position: "absolute", end: 4, bottom: 4, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 999, backgroundColor: c.coral, alignItems: "center", justifyContent: "center", boxShadow: "0px 0px 0px 2px rgba(255,255,255,.85)" } as ViewStyle}>
              <T size={11.5} w={700} color={c.onCoral} lh={1.2}>{toAr(num)}</T>
            </View>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <T size={14.5} w={700} numberOfLines={1} style={{ flexShrink: 1 }}>{x.name}</T>
            {bad && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.danger }} />}
          </View>
          <T size={12.5} tone="ink3" numberOfLines={1}>{toAr(x.stampsRequired)} أختام · {x.rewards.at(-1)?.title ?? "بدون جائزة"}</T>
        </View>
        {!action && <View style={{ marginEnd: 4 }}><ChevronIcon size={18} color={c.ink3} /></View>}
      </Pressable>
      {action}
    </View>
  );
}

/** قائمة السلسلة: ترتيب بالسحب من المقبض */
function ReorderList({ items, drag, onMove, render }: { items: Draft[]; drag: boolean; onMove: (from: number, to: number) => void; render: (x: Draft, i: number) => React.ReactNode }) {
  const [h, setH] = useState(69);
  return (
    <View style={{ gap: 8 }}>
      {items.map((x, i) => (
        <DragRow key={x.k} i={i} n={items.length} h={h + 8} drag={drag} onMove={onMove} onH={setH}>
          {render(x, i)}
        </DragRow>
      ))}
    </View>
  );
}

function DragRow({ i, n, h, drag, onMove, onH, children }: { i: number; n: number; h: number; drag: boolean; onMove: (a: number, b: number) => void; onH: (h: number) => void; children: React.ReactNode }) {
  const { c } = useTheme();
  const y = useSharedValue(0);
  const lift = useSharedValue(0);
  const g = Gesture.Pan()
    .onBegin(() => { lift.value = withSpring(1); })
    .onChange((e) => { y.value += e.changeY; })
    .onFinalize(() => {
      const to = Math.max(0, Math.min(n - 1, i + Math.round(y.value / h)));
      lift.value = withSpring(0);
      y.value = withSpring(0);
      if (to !== i) runOnJS(onMove)(i, to);
    });
  const st = useAnimatedStyle(() => ({
    zIndex: lift.value > 0.01 ? 10 : 0,
    transform: [{ translateY: y.value }, { scale: 1 + lift.value * 0.02 }],
    boxShadow: lift.value > 0.01 ? "0px 14px 30px -12px rgba(0,0,0,.35)" : "0px 0px 0px rgba(0,0,0,0)",
  }) as ViewStyle);
  const grip = drag ? (
    <GestureDetector gesture={g}>
      <View accessibilityLabel="اسحب للترتيب" style={{ width: 26, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 8 }}>
        <Grip color={c.ink3} />
      </View>
    </GestureDetector>
  ) : null;
  return (
    <Animated.View layout={LinearTransition.springify().stiffness(400).damping(32)} style={[{ borderRadius: 16 }, st]} onLayout={(e) => i === 0 && onH(e.nativeEvent.layout.height)}>
      {injectGrip(children, grip)}
    </Animated.View>
  );
}
function injectGrip(child: React.ReactNode, grip: React.ReactNode) {
  const el = child as React.ReactElement<{ grip?: React.ReactNode }>;
  return el && typeof el === "object" && "props" in el ? { ...el, props: { ...el.props, grip } } : child;
}

/** «اسحبني على ختم»: تسحب الهدية فوق البطاقة، والختم اللي تحتها يلمع، وتفلت عليه تفتح الجائزة */
function DragGift({ onHover, onDrop }: { onHover: (n: number | null) => void; onDrop: (n: number | null) => void }) {
  const { c } = useTheme();
  const x = useSharedValue(0), y = useSharedValue(0), s = useSharedValue(1);
  const g = Gesture.Pan()
    .onBegin(() => { s.value = withSpring(1.15); })
    .onChange((e) => {
      x.value += e.changeX;
      y.value += e.changeY;
      runOnJS(hover)(e.absoluteX, e.absoluteY);
    })
    .onFinalize((e) => {
      s.value = withSpring(1);
      x.value = withSpring(0);
      y.value = withSpring(0);
      runOnJS(drop)(e.absoluteX, e.absoluteY);
    });
  function hover(ax: number, ay: number) { onHover(slotAt(ax, ay)); }
  function drop(ax: number, ay: number) { onDrop(slotAt(ax, ay)); }
  const st = useAnimatedStyle(() => ({ zIndex: 60, transform: [{ translateX: x.value }, { translateY: y.value }, { scale: s.value }] }));
  return (
    <GestureDetector gesture={g}>
      <Animated.View style={[{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: c.gold2, boxShadow: "0px 8px 18px -10px rgba(120, 80, 10, .8)" } as ViewStyle, st]}>
        <GiftIcon size={18} color="#3b2a06" />
        <T size={13} w={700} color="#3b2a06" lh={1.4}>اسحبني على ختم</T>
      </Animated.View>
    </GestureDetector>
  );
}

/** مفتاح بقسمين بخلفية تنزلق (.deck-mode) */
function Seg2<V extends string>({ value, onChange, options }: { value: V; onChange: (v: V) => void; options: [V, string, (col: string) => React.ReactNode][] }) {
  const { c, mode } = useTheme();
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex(([k]) => k === value));
  const seg = w ? (w - 8 - 4) / 2 : 0;
  const bg = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(-(idx * (seg + 4)), { stiffness: 500, damping: 36 }) }] }), [idx, seg]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole="tablist" style={{ flexDirection: "row", gap: 4, padding: 4, borderRadius: 16, backgroundColor: c.cream2 }}>
      {seg > 0 && <Animated.View style={[{ position: "absolute", top: 4, bottom: 4, start: 4, width: seg, borderRadius: 12, backgroundColor: mode === "dark" ? "#1d363d" : c.paper, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle, bg]} />}
      {options.map(([k, l, ic]) => {
        const on = k === value;
        return (
          <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 6 }}>
            {ic(on ? c.coral2 : c.ink3)}
            <T size={13.5} w={700} color={on ? c.brandText : c.ink2} numberOfLines={1} lh={1.6}>{l}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** أقسام المحرر (.cd-seg): خلفية مرجانية تنزلق */
function SegTabs({ value, onChange, options, dot }: { value: Tab; onChange: (t: Tab) => void; options: [Tab, string, (col: string) => React.ReactNode][]; dot: Tab | null }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex(([k]) => k === value));
  const seg = w ? (w - 10 - 8) / 3 : 0;
  const bg = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(-(idx * (seg + 4)), { stiffness: 500, damping: 36 }) }] }), [idx, seg]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole="tablist" style={{
      flexDirection: "row", gap: 4, padding: 5, borderRadius: 20, backgroundColor: `${c.paper}e0`, backdropFilter: "blur(14px)",
      boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}`, zIndex: 20,
    } as ViewStyle}>
      {seg > 0 && <Animated.View style={[{ position: "absolute", top: 5, bottom: 5, start: 5, width: seg, borderRadius: 15, backgroundColor: c.coral }, bg]} />}
      {options.map(([k, l, ic]) => {
        const on = k === value;
        return (
          <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, alignItems: "center", gap: 2, paddingVertical: 8, paddingHorizontal: 4 }}>
            <View style={{ height: 22, alignItems: "center", justifyContent: "center" }}>{ic(on ? c.onCoral : c.ink3)}</View>
            <T size={13} w={600} color={on ? c.onCoral : c.ink2} lh={1.5}>{l}</T>
            {dot === k && <View accessibilityLabel="ينراد تعديل" style={{ position: "absolute", top: 6, end: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: c.danger, boxShadow: `0px 0px 0px 2px ${c.paper}` } as ViewStyle} />}
          </Pressable>
        );
      })}
    </View>
  );
}

function StepBtn({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press onPress={onPress} disabled={disabled} scale={0.85} style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: c.cream2, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.35 : 1 }}>
      <T size={28} lh={1.2}>{label}</T>
    </Press>
  );
}

function InfoBtn({ on, onPress, icon, warn }: { on: boolean; onPress: () => void; icon: (col: string) => React.ReactNode; warn?: boolean }) {
  const { c } = useTheme();
  const p = useSharedValue(0);
  useEffect(() => {
    if (warn && !on) p.value = withRepeat(withSequence(withTiming(1, { duration: 1000 }), withTiming(0, { duration: 1000 })), -1);
    else p.value = 0;
  }, [warn, on, p]);
  const ring = useAnimatedStyle(() => ({ boxShadow: `0px 0px 0px ${p.value * 7}px rgba(230, 176, 74, ${0.45 * (1 - p.value)})` }) as ViewStyle);
  return (
    <Animated.View entering={popIn} style={[{ borderRadius: 17 }, ring]}>
      <Press onPress={onPress} scale={0.85} accessibilityState={{ expanded: on }} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: on ? c.amber : c.amberBg, alignItems: "center", justifyContent: "center" }}>
        {icon(on ? "#2b1d05" : c.amber)}
      </Press>
    </Animated.View>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={{ gap: 6, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: c.amberBg }}>
      {children}
    </Animated.View>
  );
}

function Opt({ icon, children, onPress, disabled, danger }: { icon: (col: string) => React.ReactNode; children: React.ReactNode; onPress: () => void; disabled?: boolean; danger?: boolean }) {
  const { c } = useTheme();
  const col = danger ? c.danger : c.ink;
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 15, paddingHorizontal: 14, backgroundColor: pressed ? c.cream2 : c.paper, opacity: disabled ? 0.45 : 1 })}>
      {icon(danger ? c.danger : c.ink3)}
      <T size={14.5} w={600} color={col} style={{ flex: 1 }}>{children}</T>
    </Pressable>
  );
}

function IconGrid({ value, onChange }: { value: string; onChange: (k: string) => void }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const cols = w && w <= 420 - 36 ? 6 : 8;
  const cell = w ? (w - 6 * (cols - 1)) / cols : 0;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {cell > 0 && PRIZE_ICONS.map((ic) => {
        const on = value === ic.key;
        return (
          <Press key={ic.key} accessibilityLabel={ic.name} onPress={() => onChange(ic.key)} scale={0.9} style={{ width: cell, height: cell, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.gold2 : c.cream2, transform: [{ scale: on ? 1.06 : 1 }] }}>
            <PrizeIcon icon={ic.key} size={22} color={on ? "#3b2a06" : c.ink2} />
          </Press>
        );
      })}
    </View>
  );
}

const Grip = ({ color }: { color: string }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill={color}>
    {[6, 12, 18].map((yy) => [9, 15].map((xx) => <Circle key={`${xx}${yy}`} cx={xx} cy={yy} r={1.7} />))}
  </Svg>
);
const LayersGlyph = ({ color }: { color: string }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={8} y={8} width={12} height={12} rx={2.5} /><Path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </Svg>
);
const TrashGlyph = ({ color }: { color: string }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </Svg>
);

/* ---------- حركات ---------- */
const slideIn = (dx: number) => () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateX: dx }] }, animations: { opacity: withTiming(1, { duration: 200 }), transform: [{ translateX: withTiming(0, { duration: 200 }) }] } };
};
const tiltIn = () => {
  "worklet";
  const sp = { stiffness: 220, damping: 20 };
  return {
    initialValues: { opacity: 0.4, transform: [{ perspective: 900 }, { rotateX: "18deg" }, { translateY: 10 }] },
    animations: { opacity: withTiming(1, { duration: 250 }), transform: [{ perspective: 900 }, { rotateX: withSpring("0deg", sp) }, { translateY: withSpring(0, sp) }] },
  };
};
const panelIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 12 }] }, animations: { opacity: withTiming(1, { duration: 180 }), transform: [{ translateY: withTiming(0, { duration: 180 }) }] } };
};
const dropIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: -8 }] }, animations: { opacity: withTiming(1, { duration: 200 }), transform: [{ translateY: withSpring(0) }] } };
};
const popIn = () => {
  "worklet";
  return { initialValues: { transform: [{ scale: 0 }, { rotate: "-30deg" }] }, animations: { transform: [{ scale: withSpring(1) }, { rotate: withSpring("0deg") }] } };
};
const barIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 80 }] }, animations: { opacity: withTiming(1, { duration: 200 }), transform: [{ translateY: withSpring(0) }] } };
};
