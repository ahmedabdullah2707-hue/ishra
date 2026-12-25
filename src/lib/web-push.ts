/** إشعارات المتصفح (Web Push) لنسخة الويب: نفس طريقة الموقع القديم ونفس عامل الخدمة /sw.js، فالمشتركين القدامى يبقون */
import { api } from "./api";
import type { PushState } from "./push";

function bytes(s: string) {
  const raw = atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function vapidKey() {
  const r = await api<{ key: string | null }>("/api/push/key");
  return r.ok ? r.data.key : null;
}

export const webPush = {
  async status(): Promise<PushState> {
    if (!supported()) {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
      return ios && !installed ? "ios-install" : "unsupported";
    }
    if (Notification.permission === "denied") return "denied";
    const sub = await (await navigator.serviceWorker.register("/sw.js")).pushManager.getSubscription();
    if (!sub || Notification.permission !== "granted") return "off";
    // نحدّث الاشتراك بالسيرفر (لو تغيّر الحساب على نفس الجهاز)
    api("/api/push/subscribe", sub.toJSON());
    return "on";
  },
  async enable(): Promise<PushState> {
    const p = await Notification.requestPermission();
    if (p !== "granted") return p === "denied" ? "denied" : "off";
    const key = await vapidKey();
    if (!key) return "unsupported";
    await navigator.serviceWorker.register("/sw.js");
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }));
    return (await api("/api/push/subscribe", sub.toJSON())).ok ? "on" : "off";
  },
  async disable() {
    if (!supported()) return;
    const sub = await (await navigator.serviceWorker.getRegistration("/sw.js"))?.pushManager.getSubscription();
    if (!sub) return;
    await api("/api/push/subscribe", { endpoint: sub.endpoint }, "DELETE");
    await sub.unsubscribe();
  },
};
