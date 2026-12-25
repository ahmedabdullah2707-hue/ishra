/**
 * إشعارات الموبايل: نفس زر «إشعارات الموبايل» بالموقع، بس عبر Apple/Google بدل المتصفح.
 * الجهاز يسجل رمزه بالسيرفر، والسيرفر يدز عن طريق خدمة Expo.
 */
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import { api } from "./api";

import { webPush } from "./web-push";

export type PushState = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on";
const KEY = "ishra_push_token";

if (Platform.OS !== "web") {
  // الإشعار يبين حتى لو التطبيق مفتوح
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

async function token() {
  const projectId = (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId ?? Constants.easConfig?.projectId;
  return (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
}

export function usePush() {
  const [state, setState] = useState<PushState>("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS === "web") { webPush.status().then(setState, () => setState("unsupported")); return; }
    (async () => {
      const p = await Notifications.getPermissionsAsync();
      const saved = await SecureStore.getItemAsync(KEY);
      if (p.status === "denied" && !p.canAskAgain) return setState("denied");
      setState(p.granted && saved ? "on" : "off");
    })();
  }, []);

  const enable = useCallback(async () => {
    setBusy(true);
    try {
      if (Platform.OS === "web") return setState(await webPush.enable());
      const p = await Notifications.requestPermissionsAsync();
      if (!p.granted) return setState(p.canAskAgain ? "off" : "denied");
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", { name: "الإشعارات", importance: Notifications.AndroidImportance.DEFAULT });
      }
      const t = await token();
      const r = await api("/api/push/app", { token: t, platform: Platform.OS });
      if (r.ok) {
        await SecureStore.setItemAsync(KEY, t);
        setState("on");
      }
    } catch {
      setState("off");
    } finally {
      setBusy(false);
    }
  }, []);

  const disable = useCallback(async () => {
    setBusy(true);
    if (Platform.OS === "web") {
      await webPush.disable().catch(() => {});
      setState("off");
      return setBusy(false);
    }
    const t = await SecureStore.getItemAsync(KEY);
    if (t) await api("/api/push/app", { token: t }, "DELETE");
    await SecureStore.deleteItemAsync(KEY);
    setState("off");
    setBusy(false);
  }, []);

  return { state, busy, enable, disable };
}

/** لما الزبون يضغط على إشعار: نفتح الصفحة اللي بيه */
export function useNotificationTaps(open: (url: string) => void) {
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = (r.notification.request.content.data as { url?: string } | undefined)?.url;
      if (url) open(url);
    });
    return () => sub.remove();
  }, [open]);
}

/** يشيل تسجيل الجهاز (عند الخروج أو حذف الحساب) */
export async function forgetPushToken() {
  if (Platform.OS === "web") return webPush.disable();
  const t = await SecureStore.getItemAsync(KEY);
  if (t) await api("/api/push/app", { token: t }, "DELETE");
  await SecureStore.deleteItemAsync(KEY);
}
