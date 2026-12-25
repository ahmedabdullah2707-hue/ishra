/**
 * رحلة البطاقة بين المحفظة وصفحتها: نفس البطاقة تتحرك من مكان لمكان، مو صفحة تختفي وثانية تطلع.
 * الرئيسية تعطي مكان البطاقة، وصفحة البطاقة تعطي مكان وجهها (land)، و CardFlight يرسم الرحلة فوق الشاشتين.
 */
import { useSyncExternalStore, type ReactNode } from "react";
import type { WalletCard } from "./types";

export type Rect = { x: number; y: number; w: number; h: number };
export type Flight = { key: number; id: string; card: WalletCard; phase: "open" | "close"; from: Rect; to: Rect | null;
  /** بالرصة يبين من البطاقة رأسها بس */
  peek: boolean;
  /** وصلت لمكانها، والشاشة الثانية تكدر تبين */
  arrived?: boolean;
  /** محتوى وجه الصفحة، يذوب والبطاقة راجعة */
  face?: ReactNode;
};

let cur: Flight | null = null;
let slot: { card: WalletCard; rect: Rect; peek: boolean } | null = null;
let n = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const flight = {
  get: () => cur,
  /** البطاقة تطلع من المحفظة */
  open(card: WalletCard, from: Rect, peek: boolean) {
    slot = { card, rect: from, peek };
    cur = { key: ++n, id: card.id, card, phase: "open", from, to: null, peek };
    emit();
  },
  /** ترجع للمحفظة، إذا كانت طالعة منها. يرجع false إذا ماكو مكان ترجع له */
  close(id: string, from: Rect, face?: ReactNode, now?: Partial<WalletCard>) {
    if (slot?.card.id !== id) return false;
    cur = { key: ++n, id, card: { ...slot.card, ...now }, phase: "close", from, to: slot.rect, peek: slot.peek, face };
    slot = null;
    emit();
    return true;
  },
  canClose: (id: string) => slot?.card.id === id,
  /** المكان الحقيقي بعد ما الشاشة الثانية انرسمت */
  land(id: string, to: Rect) {
    if (!cur || cur.id !== id) return;
    cur = { ...cur, to };
    emit();
  },
  arrive(key: number) {
    if (cur?.key !== key) return;
    cur = { ...cur, arrived: true };
    emit();
  },
  end(key: number) {
    if (cur?.key !== key) return;
    cur = null;
    emit();
  },
};
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useFlight = () => useSyncExternalStore(sub, flight.get, () => null);

/** مكان عنصر بالشاشة. يرجع null إذا مو مرسوم */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function measure(el: any): Promise<Rect | null> {
  return new Promise((ok) => {
    if (!el?.measureInWindow) return ok(null);
    el.measureInWindow((x: number, y: number, w: number, h: number) => ok(w > 0 && h > 0 ? { x, y, w, h } : null));
  });
}
