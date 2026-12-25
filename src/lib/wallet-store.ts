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
