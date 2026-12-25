import { z } from "zod";

/** الهدية الحقيقية اللي يحددها المدير (مشتركة بين الواجهة والسيرفر) */
export const GIFT_KINDS = ["free_item", "discount", "gift", "other"] as const;
export type GiftKind = (typeof GIFT_KINDS)[number];

export const GiftSchema = z.object({
  title: z.string().trim().min(2, "اكتب اسم الهدية").max(40),
  details: z.string().trim().max(120).nullish().transform((v) => (v ? v : null)),
  kind: z.enum(GIFT_KINDS),
  validDays: z.number().int().min(1).max(90),
});
export type Gift = z.infer<typeof GiftSchema>;

export const VALID_CHOICES: [number, string][] = [[3, "3 أيام"], [7, "أسبوع"], [14, "أسبوعين"], [30, "شهر"]];
export const validLabel = (d: number) => VALID_CHOICES.find(([x]) => x === d)?.[1] ?? `${d} يوم`;

export const GIFT_QUICK: { title: string; kind: GiftKind }[] = [
  { title: "وجبة مجانية", kind: "free_item" },
  { title: "خدمة مجانية", kind: "free_item" },
  { title: "قهوة مجانية", kind: "free_item" },
  { title: "مشروب مجاني", kind: "free_item" },
  { title: "حلو مجاني", kind: "free_item" },
  { title: "خصم 10%", kind: "discount" },
  { title: "خصم 25%", kind: "discount" },
  { title: "هدية", kind: "gift" },
];
export const guessGiftKind = (t: string): GiftKind => (/خصم|٪|%/.test(t) ? "discount" : /هدية/.test(t) ? "gift" : "free_item");

/** رمز QR الهدية: G: + الكود، حتى الكاشير يميزه عن رمز البطاقة */
export const GIFT_PREFIX = "G:";
export const fmtCode = (c: string) => c.replace(/(.{4})(?=.)/g, "$1 ");
export const cleanCode = (c: string) => c.replace(/^G:/i, "").replace(/[\s-]/g, "").toUpperCase();

export const SOURCE_LABEL: Record<string, string> = {
  card: "من بطاقة الولاء", offer: "عرض خاص لك", reminder: "هدية رجوعك", broadcast: "هدية لكل الزبائن",
};
