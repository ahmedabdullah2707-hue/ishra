/** بيانات صفحة البطاقة. الطلب يبدي من لحظة الضغطة، والبطاقة بعدها بالطريق */
import { api } from "./api";
import type { HistoryRow, Summary } from "./types";

const get = (id: string) => api<{ summary: Summary; history: HistoryRow[] }>(`/api/app/card/${id}`);
let ahead: { id: string; at: number; res: ReturnType<typeof get> } | null = null;

export const prefetchCard = (id: string) => { ahead = { id, at: Date.now(), res: get(id) }; };
export function loadCard(id: string) {
  const a = ahead;
  ahead = null;
  return a?.id === id && Date.now() - a.at < 5000 ? a.res : get(id);
}
