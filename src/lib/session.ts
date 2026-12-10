import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** الجلسات محفوظة بخزنة الجهاز (Keychain بالآيفون). زبون وموظف كل واحد بمفتاحه */
type Kind = "customer" | "staff";
const KEY: Record<Kind, string> = { customer: "ishra_customer", staff: "ishra_staff" };
const mem: Partial<Record<Kind, string | null>> = {};

export async function getToken(k: Kind): Promise<string | null> {
  if (k in mem) return mem[k] ?? null;
  const v = Platform.OS === "web" ? globalThis.localStorage?.getItem(KEY[k]) ?? null : await SecureStore.getItemAsync(KEY[k]);
  mem[k] = v;
  return v;
}

export async function setToken(k: Kind, v: string | null) {
  mem[k] = v;
  if (Platform.OS === "web") {
    if (v) globalThis.localStorage?.setItem(KEY[k], v);
    else globalThis.localStorage?.removeItem(KEY[k]);
    return;
  }
  if (v) await SecureStore.setItemAsync(KEY[k], v);
  else await SecureStore.deleteItemAsync(KEY[k]);
}

/** دور الموظف المحفوظ (كاشير/مدير) حتى نفتح الشاشة الصحيحة */
export async function staffRole(): Promise<"cashier" | "manager" | null> {
  const t = await getToken("staff");
  if (!t) return null;
  try {
    const p = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (p.exp && p.exp * 1000 < Date.now()) return null;
    return p.role ?? null;
  } catch {
    return null;
  }
}

/** المحل موقوف أو الجلسة انتهت: نطلع الموظف لشاشة الدخول */
export async function staffOut(blocked: boolean) {
  const { router } = await import("expo-router");
  await setToken("staff", null);
  router.replace({ pathname: "/staff-login", params: blocked ? { blocked: "1" } : {} });
}
