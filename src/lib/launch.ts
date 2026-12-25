import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** الافتتاحية تشتغل مرة وحدة بكل فتحة للتطبيق، مو كل ما ترجع للترحيب */
let cold = true;
export function takeColdStart() {
  const v = cold;
  cold = false;
  return v;
}

/** شاف التعريف قبل؟ */
const SEEN = "onb_seen";
export const onboarding = {
  seen: async () => !!(Platform.OS === "web" ? globalThis.localStorage?.getItem(SEEN) : await SecureStore.getItemAsync(SEEN).catch(() => null)),
  done: () => { if (Platform.OS === "web") globalThis.localStorage?.setItem(SEEN, "1"); else SecureStore.setItemAsync(SEEN, "1").catch(() => {}); },
};

/** غطاء الافتتاحية القصيرة (للي عنده حساب): البوابة تشغّله و_layout يرسمه */
let listener: ((on: boolean) => void) | null = null;
export const launchCover = {
  subscribe(fn: (on: boolean) => void) { listener = fn; return () => { listener = null; }; },
  show: () => listener?.(true),
};
