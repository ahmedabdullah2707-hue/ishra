/** الإشعارات: الهدايا الجاهزة ورسائل المحلات (كانت ورقة بالرئيسية، صارت تبويب) */
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, View } from "react-native";
import { GiftIcon, SparkleIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { MRow, RowTitle, Thumb } from "@/components/rows";
import { T } from "@/components/T";
import { Card, Item, Screen, Skel } from "@/components/ui";
import { api, timeAgo } from "@/lib/api";
import { openUrl } from "@/lib/nav";
import type { Note, WalletCard } from "@/lib/types";
import { wallet } from "@/lib/wallet-store";
import { useTheme } from "@/theme/theme";

export default function Notifications() {
  const { c } = useTheme();
  const [d, setD] = useState<{ cards: WalletCard[]; notes: Note[] } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const r = await api<{ cards: WalletCard[]; notes: Note[] }>("/api/app/home");
    if (!r.ok) return setFailed(r.error);
    setFailed(null);
    setD(r.data);
    const ready = r.data.cards.reduce((n, x) => n + x.rewards, 0);
    // انفتحت الصفحة = انقرت الرسائل، ويبقى بالعداد بس الهدايا اللي تنتظر
    if (r.data.notes.some((n) => !n.read)) api("/api/notifications", {});
    wallet.set({ cards: r.data.cards, notif: ready });
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const ready = d?.cards.filter((x) => x.rewards > 0) ?? [];
  return (
    <Screen refresh={<RefreshControl refreshing={refreshing} tintColor={c.ink3} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
      <T display w={700} size={26} lh={1.3} style={{ marginTop: 24, marginBottom: 16 }}>الإشعارات</T>
      {!d ? (
        failed
          ? <Card><T tone="ink2" align="center">{failed}</T></Card>
          : <View style={{ gap: 10 }}><Skel h={88} r={20} /><Skel h={88} r={20} style={{ opacity: 0.7 }} /></View>
      ) : ready.length === 0 && d.notes.length === 0 ? (
        <Card style={{ paddingVertical: 30 }}><T tone="ink2" align="center">ماكو جديد. لما يجيك عرض أو تكمل بطاقة يطلع هنا.</T></Card>
      ) : (
        <View style={{ gap: 10 }}>
          {ready.map((x, i) => (
            <Item key={`r${x.id}`} i={i}>
              <MRow onPress={() => router.push({ pathname: "/card/[id]", params: { id: x.id } })}>
                <Thumb bg={c.goldSoft}><GiftIcon size={28} active color={c.gold} /></Thumb>
                <View style={{ flex: 1 }}>
                  <RowTitle>{x.rewardText}</RowTitle>
                  <T size={13} tone="ink2">جاهزة للاستلام من {x.merchant.name}</T>
                </View>
              </MRow>
            </Item>
          ))}
          {d.notes.map((n, i) => (
            <Item key={n.id} i={i + 1}>
              <MRow onPress={() => openUrl(n.url)}>
                <Thumb bg={n.color || c.hero}>
                  {n.kind === "reminder" ? <Logo text={n.logoText} name="" size={22} /> : <SparkleIcon size={28} color="#fff" />}
                </Thumb>
                <View style={{ flex: 1 }}>
                  <RowTitle unread={!n.read}>{n.title}</RowTitle>
                  <T size={13} tone="ink2">{n.body}</T>
                  <T size={13} tone="ink2">{timeAgo(n.createdAt)}</T>
                </View>
              </MRow>
            </Item>
          ))}
        </View>
      )}
    </Screen>
  );
}
