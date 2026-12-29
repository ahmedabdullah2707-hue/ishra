import { Platform } from "react-native";
import { API_URL } from "./config";
import { STORES } from "./platform";
import { getToken } from "./session";

type Res<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

/** نفس api() بالموقع. الموبايل يرسل الجلسة بهيدر، والويب بالكوكي لحالها */
export async function api<T = Record<string, unknown>>(
  url: string,
  data?: unknown,
  method: "POST" | "PATCH" | "GET" | "DELETE" = data === undefined ? "GET" : "POST",
): Promise<Res<T>> {
  try {
    const headers: Record<string, string> = { accept: "application/json" };
    if (data !== undefined) headers["content-type"] = "application/json";
    if (Platform.OS !== "web") {
      const [c, s] = await Promise.all([getToken("customer"), STORES ? getToken("staff") : null]);
      headers["x-client"] = "app";
      if (c) headers["x-app-customer"] = c;
      if (s) headers["x-app-staff"] = s;
    }
    const res = await fetch(API_URL + url, { method, headers, cache: "no-store", body: data !== undefined ? JSON.stringify(data) : undefined });
    const json = await res.json().catch(() => ({}));
    // المحل موقوف: رسالة محايدة بدون أي كلام عن اشتراك أو دفع (شرط App Store)
    if (res.status === 402) return { ok: false, error: "الحساب غير مفعّل، تواصل مع الإدارة", status: 402 };
    if (!res.ok) return { ok: false, error: json.error ?? "تعذر الاتصال", status: res.status };
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: "ماكو اتصال بالإنترنت", status: 0 };
  }
}

/** نفس timeAgo بالموقع */
export function timeAgo(iso: string | null): string {
  if (!iso) return "—";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "الآن";
  const m = Math.floor(s / 60);
  if (m < 60) return `قبل ${m} دقيقة`;
  const h = Math.floor(m / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  const d = Math.floor(h / 24);
  if (d === 1) return "أمس";
  if (d < 30) return `قبل ${d} يوم`;
  return fmtDate(iso, true);
}

const MONTHS = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"];
const toArD = (n: number) => String(n);

/** تاريخ عراقي بدون الاعتماد على Intl: "16 كانون الأول" (latn = أرقام إنگليزية) */
export function fmtDate(iso: string, latn = false) {
  const d = new Date(iso);
  // نفس ar-IQ-u-nu-latn: علامة اتجاه (RLM) قبل كل فاصل حتى يتقرى من اليمين
  if (latn) return `${d.getDate()}\u200F/${d.getMonth() + 1}\u200F/${d.getFullYear()}`;
  return `${toArD(d.getDate())} ${MONTHS[d.getMonth()]}`;
}

const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
/** "الخميس، 10 كانون الأول" (مثل ar-IQ weekday long) */
export function fmtWeekday(d = new Date()) {
  return `${DAYS[d.getDay()]}، ${fmtDate(d.toISOString())}`;
}
