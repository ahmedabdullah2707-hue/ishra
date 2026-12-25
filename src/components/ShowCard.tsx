/** «اعرض بطاقتي»: زر نص الشريط السفلي. بطاقة وحدة تنفتح على رمزها مباشرة، وأكثر من وحدة تطلع قائمة اختيار */
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { QrIcon } from "./Icons";
import { Logo } from "./Logo";
import { MRow, RowTitle, Thumb } from "./rows";
import { T } from "./T";
import { Item, Sheet, useToast } from "./ui";
import { api } from "@/lib/api";
import type { WalletCard } from "@/lib/types";
import { useWallet, wallet } from "@/lib/wallet-store";
import { useTheme } from "@/theme/theme";

const showQr = (id: string) => router.push({ pathname: "/card/[id]", params: { id, qr: "1" } });

export function useShowCard() {
  const toast = useToast();
  const [pick, setPick] = useState(false);

  async function show() {
    let cards = wallet.get().cards;
    if (!cards) {
      const r = await api<{ cards: WalletCard[] }>("/api/app/home");
      if (!r.ok) return toast(r.error, "error");
      cards = r.data.cards;
      wallet.set({ cards });
    }
    if (cards.length === 0) return toast("ما عندك بطاقة بعد. امسح رمز المحل أول", "info");
    if (cards.length === 1) return showQr(cards[0].id);
    setPick(true);
  }
  return { show, sheet: <PickCard open={pick} onClose={() => setPick(false)} /> };
}

function PickCard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const cards = useWallet().cards ?? [];
  return (
    <Sheet open={open} onClose={onClose} title="أي بطاقة تريد تعرضها؟">
      <View style={{ gap: 10 }}>
        {cards.map((x, i) => (
          <Item key={x.id} i={i}>
            <MRow onPress={() => { onClose(); showQr(x.id); }}>
              <Thumb bg={x.merchant.color}><Logo text={x.merchant.logoText} name={x.merchant.name} size={30} /></Thumb>
              <View style={{ flex: 1 }}>
                <RowTitle>{x.merchant.name}</RowTitle>
                <T size={13} tone="ink2">{x.stamps}/{x.stampsRequired} أختام{x.rewards ? " · هدية جاهزة" : ""}</T>
              </View>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.cream2, alignItems: "center", justifyContent: "center" }}>
                <QrIcon size={20} color={c.ink} />
              </View>
            </MRow>
          </Item>
        ))}
      </View>
    </Sheet>
  );
}
