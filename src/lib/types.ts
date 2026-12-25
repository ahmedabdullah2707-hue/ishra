/** أنواع البيانات اللي يرجعها السيرفر (نفس customer-data بالموقع) */
import type { CardLook, Stage } from "./card-design";

export type WalletCard = {
  id: string; stamps: number; stampsRequired: number; rewardText: string; rewards: number; offer: boolean; lastStampAt: string | null; look: CardLook;
  merchant: { name: string; slug: string; color: string; logoText: string | null; category: string };
};
export type Note = { id: string; kind: string; title: string; body: string; url: string | null; createdAt: string; read: boolean; color: string | null; logoText: string | null };

/** بطاقة الزبون كاملة (MembershipSummary بالموقع) */
export type Summary = {
  id: string; customerName: string | null; customerPhone: string; stamps: number; stampsRequired: number; rewardText: string;
  lastStampAt: string | null; joinedAt: string; rewards: { id: string; text: string; expiresAt: string }[];
  stage: Stage | null; stageCount: number; cardsDone: number; offer: { message: string; bonus: number; endsAt: string } | null;
  merchant: { id: string; name: string; color: string; logoText: string | null };
};

export type HistoryRow = { id: string; kind: string; created_at: string; amount: number; voided: boolean };
