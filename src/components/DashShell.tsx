/** هيكل صفحات لوحة التاجر: رأس المحل + عنوان الصفحة (ورجوع للقسم) + المحتوى (نفس dashboard/layout بالموقع) */
import { router } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { RefreshControl, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { QrIcon } from "./Icons";
import { Logo } from "./Logo";
import { T } from "./T";
import { IconBtn, Press, StatusScrim } from "./ui";
import { api } from "@/lib/api";
import { staffOut } from "@/lib/session";
import { useTheme } from "@/theme/theme";

export type MerchantInfo = { name: string; color: string; logoText: string | null; slug: string };
const Ctx = createContext<{ m: MerchantInfo | null; reload: () => Promise<void> }>({ m: null, reload: async () => {} });
export const useMerchant = () => useContext(Ctx);

export function MerchantProvider({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState<MerchantInfo | null>(null);
  const reload = useCallback(async () => {
    const r = await api<MerchantInfo>("/api/app/manager/info");
    if (r.ok) setM(r.data);
    else if (r.status === 401 || r.status === 402 || r.status === 403) staffOut(r.status === 402);
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return <Ctx.Provider value={{ m, reload }}>{children}</Ctx.Provider>;
}

/** يجيب بيانات صفحة من /api/app/manager/<page>، ويطلع الموظف إذا الجلسة انتهت أو المحل موقوف */
export async function dash<T>(page: string, qs = "") {
  const r = await api<T>(`/api/app/manager/${page}${qs}`);
  if (!r.ok && (r.status === 401 || r.status === 402)) staffOut(r.status === 402);
  return r;
}

export function DashScreen({ title, back, children, refresh, style, bottom = 120, footer, top }: {
  title?: string; back?: [string, string]; children: React.ReactNode; refresh?: () => Promise<unknown>; style?: StyleProp<ViewStyle>; bottom?: number; footer?: React.ReactNode;
  /** يتغير = نرجع لأعلى الصفحة */
  top?: string | number;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ref = useRef<any>(null);
  useEffect(() => { if (top !== undefined) ref.current?.scrollTo?.({ y: 0, animated: false }); }, [top]);
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { m } = useMerchant();
  const [refreshing, setRefreshing] = useState(false);
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; });
  return (
    <View style={{ flex: 1 }}>
      <View pointerEvents="none" style={{ position: "absolute", inset: 0, backgroundColor: c.cream, backgroundImage: `radial-gradient(900px 520px at 105% -8%, ${c.glow1}, transparent 60%), radial-gradient(760px 520px at -12% 108%, ${c.glow2}, transparent 60%)` } as ViewStyle} />
      <Animated.ScrollView
        ref={ref}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={refresh ? <RefreshControl refreshing={refreshing} tintColor={c.ink3} onRefresh={async () => { setRefreshing(true); await refresh(); setRefreshing(false); }} /> : undefined}
        contentContainerStyle={{ paddingTop: 18 + insets.top, paddingHorizontal: 18, paddingBottom: bottom + insets.bottom }}
      >
        {/* رأس المحل */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
            <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: m?.color ?? c.cream2, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              {m && <Logo text={m.logoText} name={m.name} size={22} />}
            </View>
            <View style={{ flex: 1 }}>
              <T size={13} tone="ink2">لوحة التاجر</T>
              <T display w={700} size={26} lh={1.25} numberOfLines={1}>{m?.name ?? " "}</T>
            </View>
          </View>
          <IconBtn label="شاشة الكاشير" onPress={() => router.push("/cashier")}><QrIcon size={22} color={c.ink} /></IconBtn>
        </View>
        {title && (
          <Animated.View key={title} entering={titleIn} style={{ gap: 2, marginBottom: 14 }}>
            {back && (
              <Press onPress={() => (router.canGoBack() ? router.back() : router.replace(back[0] as never))} scale={0.95} style={{ alignSelf: "flex-start" }}>
                <T size={13} w={600} color={c.brandText}>→ {back[1]}</T>
              </Press>
            )}
            <T display w={700} size={24} lh={1.3}>{title}</T>
          </Animated.View>
        )}
        <View style={style}>{children}</View>
      </Animated.ScrollView>
      <StatusScrim y={y} />
      {footer}
    </View>
  );
}

const titleIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 6 }] }, animations: { opacity: withTiming(1, { duration: 200 }), transform: [{ translateY: withSpring(0) }] } };
};
