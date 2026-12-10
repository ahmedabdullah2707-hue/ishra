import { colorMix } from "./color";
/** تصاميم البطاقات والأنواع المشتركة بين السيرفر والواجهة */

export const CARD_W = 1080;
export const CARD_H = 680;
export const MAX_STAGES = 6;
/** كل البطاقات المحفوظة (مستعملة + مسودات) */
export const MAX_LIBRARY = 12;

export type RewardKind = "free_item" | "discount" | "gift" | "other";
export const REWARD_KINDS: { key: RewardKind; label: string; emoji: string; example: string }[] = [
  { key: "free_item", label: "منتج مجاني", emoji: "☕", example: "قهوة مجانية" },
  { key: "discount", label: "خصم", emoji: "٪", example: "خصم ٢٠٪ على الطلب" },
  { key: "gift", label: "هدية", emoji: "🎁", example: "كوب حراري هدية" },
  { key: "other", label: "أخرى", emoji: "✨", example: "حلويات مجانية ويه الطلب" },
];

export type Milestone = { at: number; title: string; kind: RewardKind; icon?: string };

export type CardStyle = "classic" | "minimal" | "ticket" | "glass" | "bold" | "retro";
export const STYLES: { key: CardStyle; name: string }[] = [
  { key: "classic", name: "كلاسيك" },
  { key: "minimal", name: "بسيط" },
  { key: "ticket", name: "تذكرة" },
  { key: "glass", name: "زجاجي" },
  { key: "bold", name: "عريض" },
  { key: "retro", name: "ريترو" },
];
export type StampKind = "stamp" | "coffee" | "star" | "heart" | "check" | "dot" | "logo";
export const STAMPS: { key: StampKind; name: string }[] = [
  { key: "stamp", name: "ختم" },
  { key: "coffee", name: "كوب" },
  { key: "star", name: "نجمة" },
  { key: "heart", name: "قلب" },
  { key: "check", name: "صح" },
  { key: "dot", name: "نقطة" },
  { key: "logo", name: "شعارك" },
];

/** تصاميم جاهزة: شكل + لون + ختم، بضغطة وحدة */
export const PRESETS: { key: string; name: string; style: CardStyle; template: string; stamp: StampKind }[] = [
  { key: "p-classic", name: "كلاسيك", style: "classic", template: "brand", stamp: "stamp" },
  { key: "p-coffee", name: "تذكرة قهوة", style: "ticket", template: "espresso", stamp: "coffee" },
  { key: "p-glass", name: "زجاج ليلي", style: "glass", template: "midnight", stamp: "star" },
  { key: "p-minimal", name: "بسيط أسود", style: "minimal", template: "mono", stamp: "dot" },
  { key: "p-bold", name: "غروب عريض", style: "bold", template: "sunset", stamp: "check" },
  { key: "p-retro", name: "ريترو", style: "retro", template: "sand", stamp: "stamp" },
  { key: "p-rose", name: "ورد", style: "glass", template: "rose", stamp: "heart" },
  { key: "p-gold", name: "ذهبي فاخر", style: "classic", template: "gold", stamp: "star" },
  { key: "p-ocean", name: "بحري", style: "minimal", template: "ocean", stamp: "check" },
  { key: "p-forest", name: "تذكرة خضراء", style: "ticket", template: "forest", stamp: "coffee" },
  { key: "p-logo", name: "بشعارك", style: "classic", template: "brand", stamp: "logo" },
  { key: "p-night", name: "ليلي عريض", style: "bold", template: "midnight", stamp: "star" },
];

export type Stage = {
  position: number;
  name: string;
  stampsRequired: number;
  template: string;
  style: CardStyle;
  stamp: StampKind;
  imageId: string | null;
  rewards: Milestone[];
  /** مستعملة بالسلسلة؟ (لا = مسودة محفوظة) */
  active?: boolean;
};

export type Theme = { key: string; name: string; bg: string; ink: string; stampInk: string };

/** "brand" يستخدم لون المحل نفسه */
export const THEMES: Theme[] = [
  { key: "brand", name: "لون المحل", bg: "", ink: "#fff", stampInk: "" },
  { key: "forest", name: "غابة", bg: "linear-gradient(140deg,#0d3326 0%,#1d6a4d 100%)", ink: "#fff", stampInk: "#1d6a4d" },
  { key: "espresso", name: "إسبريسو", bg: "linear-gradient(140deg,#2a1810 0%,#7a4a2e 100%)", ink: "#fff", stampInk: "#5a3420" },
  { key: "midnight", name: "منتصف الليل", bg: "linear-gradient(140deg,#0b1024 0%,#3730a3 100%)", ink: "#fff", stampInk: "#3730a3" },
  { key: "sunset", name: "غروب", bg: "linear-gradient(140deg,#ea580c 0%,#be185d 100%)", ink: "#fff", stampInk: "#be185d" },
  { key: "ocean", name: "بحر", bg: "linear-gradient(140deg,#0c4a6e 0%,#0891b2 100%)", ink: "#fff", stampInk: "#0c4a6e" },
  { key: "rose", name: "ورد", bg: "linear-gradient(140deg,#9d174d 0%,#f472b6 100%)", ink: "#fff", stampInk: "#9d174d" },
  { key: "gold", name: "ذهبي", bg: "linear-gradient(140deg,#2b2007 0%,#a16207 60%,#d4a017 100%)", ink: "#fff", stampInk: "#7a4f06" },
  { key: "sand", name: "رملي", bg: "linear-gradient(140deg,#f3e6cc 0%,#d6b98a 100%)", ink: "#2b1d0e", stampInk: "#7a5a2e" },
  { key: "mono", name: "أسود", bg: "linear-gradient(140deg,#09090b 0%,#3f3f46 100%)", ink: "#fff", stampInk: "#18181b" },
];

export function themeOf(key: string, brandColor: string): Theme {
  const t = THEMES.find((x) => x.key === key) ?? THEMES[0];
  if (t.key !== "brand") return t;
  return {
    ...t,
    bg: `radial-gradient(120% 90% at 100% 0%, ${colorMix(brandColor, 70, "#ffffff", 12)} 0%, transparent 55%), ${brandColor}`,
    stampInk: brandColor,
  };
}

import { API_URL } from "./config";
export const mediaUrl = (id: string) => `${API_URL}/api/media/${id}`;

/** تصميم جاهز للعرض (يمرر للبطاقة) */
export type CardLook = {
  style: CardStyle;
  stamp: StampKind;
  bg: string;
  ink: string;
  stampInk: string;
  image: string | null;
  milestones: Milestone[];
  stageLabel: string | null; // "البطاقة ٢ من ٦"
};

export function lookFor(stage: Stage | null, brandColor: string, count = 1): CardLook {
  const t = themeOf(stage?.template ?? "brand", brandColor);
  return {
    style: stage?.style ?? "classic",
    stamp: stage?.stamp ?? "stamp",
    bg: t.bg,
    ink: stage?.imageId ? "#fff" : t.ink,
    stampInk: t.stampInk,
    image: stage?.imageId ? mediaUrl(stage.imageId) : null,
    milestones: stage?.rewards ?? [],
    stageLabel: stage && count > 1 ? `${stage.name} · ${toAr(stage.position)} من ${toAr(count)}` : null,
  };
}

/** أرقام عربية بدون الاعتماد على Intl (Hermes ما يضمن ar-IQ) */
export const toAr = (n: number | string) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]).replace(/,/g, "٬");

/** الجائزة الجاية للزبون بهالبطاقة */
export function nextMilestone(ms: Milestone[], stamps: number) {
  return [...ms].sort((a, b) => a.at - b.at).find((m) => m.at > stamps) ?? null;
}
