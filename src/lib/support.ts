/** تصنيفات الشكاوي (نفس lib/support بالموقع) */
export type Category = "service" | "stamp" | "reward" | "app" | "billing" | "suggestion" | "other";
export const CATEGORY: Record<Category, string> = {
  service: "الخدمة بالمحل",
  stamp: "ختم ما انحسب",
  reward: "مشكلة بالجائزة",
  app: "مشكلة بالتطبيق",
  billing: "الاشتراك والدفع",
  suggestion: "اقتراح",
  other: "شي ثاني",
};
