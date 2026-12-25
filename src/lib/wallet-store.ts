/** بطاقات الزبون وعدد الإشعارات: الرئيسية تعبّيها، والشريط السفلي يقراها بأي صفحة */
import { useSyncExternalStore } from "react";
import type { WalletCard } from "./types";

type State = { cards: WalletCard[] | null; notif: number };
let state: State = { cards: null, notif: 0 };
const subs = new Set<() => void>();

export const wallet = {
  get: () => state,
  set: (p: Partial<State>) => {
    state = { ...state, ...p };
    subs.forEach((f) => f());
  },
  clear: () => wallet.set({ cards: null, notif: 0 }),
};
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useWallet = () => useSyncExternalStore(subscribe, wallet.get, wallet.get);

/** السطر تحت اسم المحل. وهي بالمحفظة الأختام مغطاية، فهذا السطر يگول كم باقي */
export function walletNote(x: WalletCard, covered: boolean) {
  if (!covered) return x.offer ? "عندك عرض خاص" : undefined;
  const n = Math.max(0, x.stampsRequired - x.stamps);
  const left = n === 0 ? "مكتملة" : n === 1 ? "باقي ختم واحد" : n === 2 ? "باقي ختمين" : `باقي ${n}${n < 11 ? " أختام" : " ختم"}`;
  return x.offer ? `${left} · عندك عرض خاص` : `${left} على ${x.rewardText}`;
}
