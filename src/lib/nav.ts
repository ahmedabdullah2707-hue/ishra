import { router } from "expo-router";

/** رابط من السيرفر (مسار موقع مثل /card/… أو /rewards/…) → شاشة بالتطبيق */
export function openUrl(url: string | null | undefined) {
  if (!url || url === "/") return router.navigate("/(customer)");
  router.push(url as never);
}
