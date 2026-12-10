/** المساعدة: فيديوهات التعليم، فورم الشكوى، وقائمة الشكاوي (نفس Support بالموقع) */
import { Image } from "expo-image";
import { useState } from "react";
import { Linking, Platform, View, type ViewStyle } from "react-native";
import Animated, { withDelay, withSpring, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { WebView } from "react-native-webview";
import { T } from "./T";
import { Btn, Card, Chips, Input, Press, Select, Sheet, Tag, TwoTabs } from "./ui";
import { api, timeAgo } from "@/lib/api";
import { useTheme } from "@/theme/theme";

type Tut = { id: string; title: string; youtube_id: string };
type Opt = [string, string];

function rise(i: number) {
  return () => {
    "worklet";
    const d = Math.min(i, 8) * 50;
    return {
      initialValues: { opacity: 0, transform: [{ translateY: 14 }] },
      animations: { opacity: withDelay(d, withTiming(1, { duration: 250 })), transform: [{ translateY: withDelay(d, withSpring(0, { stiffness: 300, damping: 26 })) }] },
    };
  };
}

/** فيديوهات التعليم: صورة الفيديو، والضغط يشغله داخل التطبيق */
export function TutorialList({ items, empty = "ماكو فيديوهات بعد." }: { items: Tut[]; empty?: string }) {
  const { c } = useTheme();
  const [open, setOpen] = useState<Tut | null>(null);
  if (items.length === 0) return <Card style={{ paddingVertical: 30 }}><T tone="ink2" align="center">{empty}</T></Card>;
  return (
    <>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {items.map((t, i) => (
          <Animated.View key={t.id} entering={rise(i)} style={{ width: "48.5%", flexGrow: 1 }}>
            <Press onPress={() => setOpen(t)} scale={0.97} style={{ gap: 8, paddingBottom: 12, borderRadius: 20, overflow: "hidden", backgroundColor: c.paper, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
              <View style={{ aspectRatio: 16 / 9, backgroundColor: c.cream2, overflow: "hidden" }}>
                <Image source={{ uri: `https://i.ytimg.com/vi/${t.youtube_id}/mqdefault.jpg` }} contentFit="cover" style={{ position: "absolute", inset: 0 } as object} />
                <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center" }}>
                  <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(0,0,0,.55)", alignItems: "center", justifyContent: "center" }}>
                    <Svg viewBox="0 0 24 24" width={20} height={20}><Path d="M8 5.5v13l11-6.5z" fill="#fff" /></Svg>
                  </View>
                </View>
              </View>
              <T size={14} w={700} lh={1.45} style={{ paddingHorizontal: 12 }}>{t.title}</T>
            </Press>
          </Animated.View>
        ))}
      </View>
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.title}>
        {open && (
          <View style={{ gap: 12 }}>
            <View style={{ aspectRatio: 16 / 9, borderRadius: 16, overflow: "hidden", backgroundColor: "#000" }}>
              {Platform.OS === "web" ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${open.youtube_id}?autoplay=1&rel=0&playsinline=1`}
                  title={open.title}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  style={{ border: 0, width: "100%", height: "100%" }}
                />
              ) : (
                <WebView
                  source={{ uri: `https://www.youtube-nocookie.com/embed/${open.youtube_id}?autoplay=1&rel=0&playsinline=1` }}
                  allowsInlineMediaPlayback
                  mediaPlaybackRequiresUserAction={false}
                  allowsFullscreenVideo
                  style={{ flex: 1, backgroundColor: "#000" }}
                />
              )}
            </View>
            <Btn kind="secondary" sm onPress={() => Linking.openURL(`https://www.youtube.com/watch?v=${open.youtube_id}`)}>افتحه بيوتيوب</Btn>
          </View>
        )}
      </Sheet>
    </>
  );
}

/** فورم الشكوى: للزبون (يختار المحل أو الإدارة) وللمدير (للإدارة بس) */
export function ComplaintForm({ endpoint, categories, merchants, placeholder = "اكتب شنو صار بالتفصيل...", onSent }: {
  endpoint: string; categories: Opt[]; merchants?: Opt[]; placeholder?: string; onSent?: () => void;
}) {
  const { c } = useTheme();
  const [target, setTarget] = useState<"merchant" | "platform">(merchants?.length ? "merchant" : "platform");
  const [merchantId, setMerchantId] = useState(merchants?.[0]?.[0] ?? "");
  const [category, setCategory] = useState(categories[0][0]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  async function send() {
    if (message.trim().length < 5) return setMsg({ ok: false, t: "اكتب شوية تفاصيل حتى نفهم المشكلة" });
    setBusy(true);
    setMsg(null);
    const payload = merchants ? { target, merchantId: target === "merchant" ? merchantId : undefined, category, message } : { category, message };
    const r = await api(endpoint, payload);
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, t: r.error });
    setMessage("");
    setMsg({ ok: true, t: "وصلت، شكراً إلك. راح نتابعها 🙏" });
    onSent?.();
  }

  return (
    <Card style={{ gap: 12 }}>
      {merchants && merchants.length > 0 && (
        <TwoTabs value={target} onChange={setTarget} options={[["merchant", "على محل"], ["platform", "لإدارة التطبيق"]]} />
      )}
      {merchants && target === "merchant" && (
        <View style={{ gap: 6 }}>
          <T size={13} tone="ink2">المحل</T>
          <Select value={merchantId} onChange={setMerchantId} options={merchants} title="المحل" />
        </View>
      )}
      <View style={{ gap: 6 }}>
        <T size={13} tone="ink2">نوعها</T>
        <Chips value={category} onChange={setCategory} options={categories} />
      </View>
      <Input area rows={4} multiline maxLength={1000} value={message} onChangeText={setMessage} placeholder={placeholder} />
      {msg && <T size={13} w={600} color={msg.ok ? c.mint : c.danger}>{msg.t}</T>}
      <Btn disabled={busy} onPress={send}>{busy ? "جاري الإرسال..." : "أرسل"}</Btn>
    </Card>
  );
}

export type CRow = {
  id: string; category: string; message: string; status: "open" | "resolved"; reply: string | null;
  created_at: string; from_name: string | null; merchant_name: string | null; from_kind?: "customer" | "staff";
};

/** قائمة شكاوي؛ إذا انطى endpoint يطلع زر «تم الحل» مع رد اختياري */
export function ComplaintList({ items, labels, resolveEndpoint, empty, show = "from", onChange }: {
  items: CRow[]; labels: Record<string, string>; resolveEndpoint?: string; empty: string; show?: "from" | "merchant" | "both"; onChange?: () => void;
}) {
  if (items.length === 0) return <Card style={{ paddingVertical: 30 }}><T tone="ink2" align="center">{empty}</T></Card>;
  return (
    <View style={{ gap: 8 }}>
      {items.map((x, i) => <ComplaintItem key={x.id} c={x} i={i} labels={labels} resolveEndpoint={resolveEndpoint} show={show} onChange={onChange} />)}
    </View>
  );
}

function ComplaintItem({ c: x, i, labels, resolveEndpoint, show, onChange }: { c: CRow; i: number; labels: Record<string, string>; resolveEndpoint?: string; show: "from" | "merchant" | "both"; onChange?: () => void }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const who = [show !== "merchant" ? x.from_name || "زبون" : null, show !== "from" && !(show === "both" && x.from_kind === "staff") ? x.merchant_name : null].filter(Boolean).join(" · ");

  async function resolve() {
    if (!resolveEndpoint) return;
    setBusy(true);
    const r = await api(resolveEndpoint, { id: x.id, reply: reply || undefined }, "PATCH");
    setBusy(false);
    if (r.ok) { setOpen(false); onChange?.(); }
  }

  const isOpen = x.status === "open";
  return (
    <Animated.View entering={rise(Math.min(i, 10))} style={{
      gap: 8, padding: 14, borderRadius: 20, backgroundColor: c.paper,
      boxShadow: isOpen ? `${c.shadowSm}, inset -3px 0px 0px ${c.amber}, 0px 0px 0px 1px ${c.lineSoft}` : `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}`,
    } as ViewStyle}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <Tag>{labels[x.category] ?? x.category}</Tag>
        <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: isOpen ? c.amberBg : c.mintBg }}>
          <T size={11} w={700} lh={1.4} color={isOpen ? c.amber : c.mint}>{isOpen ? "مفتوحة" : "انحلّت"}</T>
        </View>
      </View>
      <T size={15} lh={1.6}>{x.message}</T>
      <T size={13} tone="ink2">{who ? `${who} · ` : ""}{timeAgo(x.created_at)}</T>
      {x.reply ? (
        <View style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.mintBg }}>
          <T size={14}><T size={14} w={700}>الرد:</T> {x.reply}</T>
        </View>
      ) : null}
      {resolveEndpoint && isOpen && (
        open ? (
          <View style={{ gap: 8, marginTop: 4 }}>
            <Input area rows={2} multiline maxLength={1000} value={reply} onChangeText={setReply} placeholder="رد على صاحب الشكوى (اختياري)" />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Btn sm disabled={busy} onPress={resolve}>{busy ? "..." : "تم الحل"}</Btn>
              <Btn sm kind="secondary" onPress={() => setOpen(false)}>إلغاء</Btn>
            </View>
          </View>
        ) : (
          <Btn sm kind="secondary" onPress={() => setOpen(true)} style={{ marginTop: 4 }}>علّمها انحلّت</Btn>
        )
      )}
    </Animated.View>
  );
}
