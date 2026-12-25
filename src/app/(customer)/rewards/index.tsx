/** مكافآتي: الهدايا الجاهزة والعروض الخاصة والبطاقات القريبة تكمل (نفس RewardsView بالموقع) */
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { RefreshControl, View, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { GiftArt } from "@/components/Art";
import { HeroGreen } from "@/components/Hero";
import { ArrowIcon, GiftIcon, SparkleIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { Bar, Kpi, MRow, Nudge, RowTitle, Thumb } from "@/components/rows";
import { CountUp } from "@/components/Stats";
import { T } from "@/components/T";
import { Card, Item, Screen, Skel } from "@/components/ui";
import { api } from "@/lib/api";
import { enter } from "@/theme/motion";
import { useTheme } from "@/theme/theme";
import type { WalletCard } from "@/lib/types";

type Raw = {
  redeemed: number;
  rewards: { id: string; membership_id: string; reward_text: string; expires_at: string; name: string; color: string; logo_text: string | null; details: string | null; source: string }[];
  offers: { membership_id: string; message: string; bonus_stamps: number; ends_at: string; name: string; color: string; logo_text: string | null }[];
  cards: WalletCard[];
};

const days = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000));

export default function RewardsScreen() {
  const { c } = useTheme();
  const [d, setD] = useState<Raw | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const r = await api<Raw>("/api/app/rewards");
    if (r.ok) setD(r.data);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const rewards = d?.rewards ?? [];
  const offers = d?.offers ?? [];
  const near = (d?.cards ?? [])
    .filter((x) => x.stampsRequired - x.stamps <= 2)
    .map((x) => ({ id: x.id, name: x.merchant.name, color: x.merchant.color, logo: x.merchant.logoText, left: x.stampsRequired - x.stamps, reward: x.rewardText, pct: x.stamps / x.stampsRequired }));

  return (
    <Screen refresh={<RefreshControl refreshing={refreshing} tintColor={c.ink3} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
      <HeroGreen style={{ paddingTop: 24 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T size={13} w={600} color={c.gold2}>مكافآتي</T>
            <T display w={700} size={30} lh={1.25} color="#fff" style={{ marginTop: 4, marginBottom: 6 }}>{"كل ما تزور أكثر،\nتكسب أكثر"}</T>
          </View>
          <Animated.View style={enter.scale(0, 80)}><GiftArt size={86} ribbon="#f29a7c" /></Animated.View>
        </View>
      </HeroGreen>
      <View style={{ marginTop: -36, zIndex: 2, flexDirection: "row", gap: 12 }}>
        <Kpi v={d ? <CountUp value={rewards.length} /> : "—"} l="هدايا جاهزة" color={c.gold} />
        <Kpi v={d ? <CountUp value={d.redeemed} /> : "—"} l="استلمتها لحد هسه" />
      </View>

      <T display w={700} size={19} lh={1.3} style={{ marginTop: 26, marginBottom: 12 }}>هداياك</T>
      {rewards.length > 0 && <T size={13} tone="ink2" style={{ marginTop: -6, marginBottom: 13 }}>اضغط على الهدية حتى تفتح رمزها عند الموظف.</T>}
      {!d ? (
        <View style={{ gap: 10 }}><Skel h={88} r={20} /><Skel h={88} r={20} style={{ opacity: 0.7 }} /></View>
      ) : rewards.length === 0 ? (
        <Card style={{ paddingVertical: 30, paddingHorizontal: 16 }}>
          <T size={13} tone="ink2" align="center">ماكو هدايا جاهزة هسه. كمّل أختام بطاقاتك، أو انتظر هدايا المحلات، وتطلع هنا.</T>
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {rewards.map((r, i) => (
            <Item key={r.id} i={i}>
              <MRow onPress={() => router.push({ pathname: "/rewards/[id]", params: { id: r.id } })} style={{ backgroundImage: c.gift, boxShadow: c.shadow, overflow: "hidden" } as ViewStyle}>
                {i === 0 ? <Nudge><Thumb bg={c.gold2}><GiftIcon size={32} active color={c.forest950} /></Thumb></Nudge> : <Thumb bg={c.gold2}><GiftIcon size={32} active color={c.forest950} /></Thumb>}
                <View style={{ flex: 1 }}>
                  <T w={700} color="#fff">{r.reward_text}</T>
                  {r.details && <T size={13} color="rgba(255,255,255,0.8)">{r.details}</T>}
                  <T size={13} color="rgba(255,255,255,0.7)">
                    من {r.name} · {days(r.expires_at) <= 7 ? <T size={13} w={700} color={c.gold2}>تنتهي بعد {days(r.expires_at)} يوم</T> : `صالحة ${days(r.expires_at)} يوم`}
                  </T>
                </View>
                <ArrowIcon size={18} color="#fff" />
              </MRow>
            </Item>
          ))}
        </View>
      )}

      {offers.length > 0 && (
        <>
          <T display w={700} size={19} lh={1.3} style={{ marginTop: 26, marginBottom: 12 }}>عروض خاصة لك</T>
          <View style={{ gap: 10 }}>
            {offers.map((o, i) => (
              <Item key={i} i={i}>
                <MRow onPress={() => router.push({ pathname: "/card/[id]", params: { id: o.membership_id } })}>
                  <Thumb bg={o.color}><SparkleIcon size={28} color="#fff" /></Thumb>
                  <View style={{ flex: 1 }}>
                    <RowTitle>{o.name}</RowTitle>
                    <T size={13} tone="ink2">{o.message}</T>
                    <T size={13} w={600} color={c.brandText}>{o.bonus_stamps > 0 ? `+${o.bonus_stamps} ختم هدية · ` : ""}باقي {days(o.ends_at)} يوم</T>
                  </View>
                </MRow>
              </Item>
            ))}
          </View>
        </>
      )}

      {near.length > 0 && (
        <>
          <T display w={700} size={19} lh={1.3} style={{ marginTop: 26, marginBottom: 12 }}>قريبة تكمل</T>
          <View style={{ gap: 10 }}>
            {near.map((n, i) => (
              <Item key={n.id} i={i}>
                <MRow onPress={() => router.push({ pathname: "/card/[id]", params: { id: n.id } })}>
                  <Thumb bg={n.color}><Logo text={n.logo} name={n.name} size={30} /></Thumb>
                  <View style={{ flex: 1 }}>
                    <RowTitle>{n.name}</RowTitle>
                    <T size={13} tone="ink2">باقي {n.left} {n.left === 1 ? "ختم" : "أختام"} على {n.reward}</T>
                    <View style={{ marginTop: 8 }}><Bar pct={n.pct} color={c.gold} /></View>
                  </View>
                </MRow>
              </Item>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

