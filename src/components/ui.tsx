/**
 * عناصر الواجهة الأساسية: نسخة من .btn و .input و .card و .chips و .switch و .segmented و .sheet بالموقع.
 */
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { createContext, forwardRef, useCallback, useContext, useEffect, useState } from "react";
import {
  ActivityIndicator, Modal, Platform, Pressable as RNPressable, ScrollView, StyleSheet, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn, FadeOut, LinearTransition, runOnJS, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
  ZoomIn, type SharedValue,
} from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { alpha, colorMix } from "@/lib/color";
import { useTheme } from "@/theme/theme";
import { ArrowIcon, CheckIcon, SparkleIcon } from "./Icons";
import { T } from "./T";

const SPRING = { stiffness: 500, damping: 30 };

/* ---------------- زر ينضغط لجوه ويرتد (Pressable بالموقع) ---------------- */
const OUTER_KEYS = ["alignSelf", "flex", "flexGrow", "flexShrink", "flexBasis", "width", "margin", "marginTop", "marginBottom", "marginLeft", "marginRight", "marginHorizontal", "marginVertical", "marginStart", "marginEnd"] as const;

export function Press({ children, style, onPress, scale = 0.96, haptic, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; scale?: number; haptic?: boolean; children?: React.ReactNode }) {
  const s = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  // خصائص التموضع لازم تكون على الغلاف الخارجي حتى تشتغل (مثل alignSelf و flex و الهوامش)
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  for (const k of OUTER_KEYS) if (k in flat) outer[k] = flat[k];
  const inner: Record<string, unknown> = { ...flat };
  for (const k of OUTER_KEYS) delete inner[k];
  if ("width" in outer) inner.width = "100%";
  if (outer.flex != null || outer.flexGrow != null) inner.flexGrow = 1;
  return (
    <RNPressable
      {...rest}
      style={outer as ViewStyle}
      onPressIn={(e) => { s.value = withSpring(scale, SPRING); rest.onPressIn?.(e); }}
      onPressOut={(e) => { s.value = withSpring(1, SPRING); rest.onPressOut?.(e); }}
      onPress={(e) => { if (haptic && Platform.OS !== "web") Haptics.selectionAsync().catch(() => {}); onPress?.(e); }}
    >
      <Animated.View style={[st, inner as ViewStyle]}>{children}</Animated.View>
    </RNPressable>
  );
}

/* ---------------- .btn ---------------- */
type BtnKind = "primary" | "secondary" | "ghost" | "accent" | "light" | "glass" | "danger";
export function Btn({ children, kind = "primary", sm, disabled, loading, onPress, style, icon, iconEnd, full = true }: {
  children?: React.ReactNode; kind?: BtnKind; sm?: boolean; disabled?: boolean; loading?: boolean; onPress?: () => void;
  style?: StyleProp<ViewStyle>; icon?: (color: string) => React.ReactNode; iconEnd?: (color: string) => React.ReactNode; full?: boolean;
}) {
  const { c, mode } = useTheme();
  const dis = disabled || loading;
  const v: Record<BtnKind, { bg: string; color: string; shadow?: string }> = {
    primary: { bg: `linear-gradient(180deg, ${colorMix(c.coral, 88, "#ffffff", 12)}, ${c.coral})`, color: c.onCoral, shadow: "inset 0px 1px 0px rgba(255,255,255,0.35), 0px 12px 24px -14px rgba(200,96,66,0.75)" },
    secondary: { bg: c.cream2, color: c.ink },
    ghost: { bg: "transparent", color: c.brandText },
    accent: { bg: `linear-gradient(180deg, ${c.gold2}, ${c.gold})`, color: "#2b1d07", shadow: "0px 8px 20px -10px rgba(180,126,40,0.7)" },
    light: { bg: mode === "dark" ? "#f4f2ee" : "#fffdf9", color: "#163a44" },
    glass: { bg: "rgba(255,255,255,0.12)", color: "#fff", shadow: "inset 0px 0px 0px 1px rgba(255,255,255,0.18)" },
    danger: { bg: c.dangerBg, color: c.danger },
  };
  const k = dis ? { bg: c.cream2, color: c.ink3 } : v[kind];
  const grad = k.bg.startsWith("linear");
  return (
    <Press
      disabled={dis}
      onPress={onPress}
      haptic
      style={[
        {
          minHeight: sm ? 38 : kind === "ghost" ? 44 : 54, paddingHorizontal: sm ? 16 : 22, borderRadius: 999,
          flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
          alignSelf: full && !sm ? "stretch" : "flex-start", overflow: "hidden",
          ...(grad ? { backgroundImage: k.bg } : { backgroundColor: k.bg }),
          boxShadow: dis ? undefined : k.shadow,
        } as ViewStyle,
        style,
      ]}
    >
      {loading ? <Spinner color={k.color} /> : (
        <>
          {icon?.(k.color)}
          {typeof children === "string" ? <T size={sm ? 14 : 16} w={700} color={k.color} align="center">{children}</T> : children}
          {iconEnd?.(k.color)}
        </>
      )}
    </Press>
  );
}

/* ---------------- .icon-btn ---------------- */
export function IconBtn({ children, onPress, dark, label, style, badge }: { children: React.ReactNode; onPress?: () => void; dark?: boolean; label?: string; style?: StyleProp<ViewStyle>; badge?: number }) {
  const { c } = useTheme();
  return (
    <Press onPress={onPress} scale={0.88} accessibilityLabel={label} style={[{
      width: 44, height: 44, borderRadius: 999, alignItems: "center", justifyContent: "center",
      backgroundColor: dark ? "rgba(255,255,255,0.12)" : c.paper,
      boxShadow: dark ? undefined : `${c.shadowSm}, 0px 0px 0px 1px ${c.line}`,
    } as ViewStyle, style]}>
      {children}
      {!!badge && (
        <View style={{ position: "absolute", top: -2, end: -2, minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: 9, backgroundColor: c.gold, borderWidth: 2, borderColor: c.cream, alignItems: "center", justifyContent: "center" }}>
          <T size={11} w={700} color="#2b1d07" lh={1}>{badge}</T>
        </View>
      )}
    </Press>
  );
}

/* ---------------- .card و .tile ---------------- */
export function Card({ children, style, pad = 18, tile }: { children?: React.ReactNode; style?: StyleProp<ViewStyle>; pad?: number; tile?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={[{
      backgroundColor: c.paper, borderRadius: tile ? 18 : 20, padding: tile ? 14 : pad,
      boxShadow: `${tile ? c.shadowSm : c.shadow}, 0px 0px 0px 1px ${c.lineSoft}`,
    } as ViewStyle, style]}>{children}</View>
  );
}

/* ---------------- .field + .input ---------------- */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const Input = forwardRef<any, TextInputProps & { ltr?: boolean; sm?: boolean; area?: boolean; rows?: number }>(function Input({ ltr, sm, area, rows = 3, style, ...rest }, ref) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={c.ink3}
      {...rest}
      multiline={area || rest.multiline}
      onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
      onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
      style={[{
        minHeight: area ? Math.max(90, rows * Math.round((sm ? 15 : 17) * 1.6) + 24 + 3) : sm ? 44 : 54, borderRadius: sm ? 12 : 16, borderWidth: 1.5,
        borderColor: focus ? c.forest700 : c.line, backgroundColor: c.paper,
        paddingHorizontal: 16, paddingVertical: area ? 12 : 0, fontSize: sm ? (Platform.OS === "web" ? 16 : 15) : 17, // أقل من 16 يخلي سفاري يكبّر الصفحة
        color: c.ink,
        fontFamily: "IBMPlexSansArabic_400Regular",
        textAlign: ltr ? "left" : "right", writingDirection: ltr ? "ltr" : "rtl", letterSpacing: ltr ? 0.5 : 0,
        textAlignVertical: area ? "top" : "center",
        boxShadow: focus ? `0px 0px 0px 4px ${alpha(c.forest700, 0.18)}` : undefined,
        ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null),
      } as ViewStyle, style as object]}
    />
  );
});

export function Field({ label, children, hint }: { label?: React.ReactNode; children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      {label != null && (typeof label === "string" ? <T size={14} w={500} tone="ink2">{label}</T> : label)}
      {children}
      {hint != null && (typeof hint === "string" ? <T size={13} tone="ink2">{hint}</T> : hint)}
    </View>
  );
}

/* ---------------- .alert ---------------- */
export function Alert({ kind = "error", children }: { kind?: "error" | "ok" | "warn"; children: React.ReactNode }) {
  const { c } = useTheme();
  const [bg, fg] = kind === "error" ? [c.dangerBg, c.danger] : kind === "ok" ? [c.okBg, c.ok] : [c.warnBg, c.warn];
  return (
    <Animated.View entering={FadeIn} style={{ borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: bg }}>
      <T size={14} color={fg}>{children}</T>
    </Animated.View>
  );
}

/* ---------------- .chips ---------------- */
export function Chips<V extends string | number>({ value, onChange, options, disabled, size = 13 }: { value: V | null; onChange: (v: V) => void; options: [V, string][]; disabled?: (v: V) => boolean; size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {options.map(([v, l]) => {
        const on = v === value;
        const dis = disabled?.(v);
        return (
          <Press key={String(v)} disabled={dis} onPress={() => onChange(v)} haptic style={[{
            borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13,
            backgroundColor: on ? c.coral : c.paper,
            boxShadow: on ? undefined : `inset 0px 0px 0px 1.5px ${c.line}`, opacity: dis ? 0.4 : 1,
          } as ViewStyle]}>
            <T size={size} w={on ? 600 : 400} color={on ? c.onCoral : c.ink2} lh={size > 13 ? 1.6 : 1.5}>{l}</T>
          </Press>
        );
      })}
    </View>
  );
}

/* ---------------- .switch ---------------- */
export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  const x = useSharedValue(on ? 22 : 0);
  useEffect(() => { x.value = withSpring(on ? 22 : 0, { stiffness: 700, damping: 30 }); }, [on, x]);
  // RTL: البداية يمين، فالمفتاح يتحرك لليسار لما يشتغل (مثل justify-content بالموقع)
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: Platform.OS === "web" ? -x.value : -x.value }] }));
  return (
    <RNPressable accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={() => { if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {}); onChange(!on); }}
      style={{ width: 52, height: 30, borderRadius: 999, padding: 3, backgroundColor: on ? c.forest800 : c.cream2, boxShadow: on ? undefined : `inset 0px 0px 0px 1px ${c.line}`, flexDirection: "row" } as ViewStyle}>
      <Animated.View style={[{ width: 24, height: 24, borderRadius: 999, backgroundColor: "#fff", boxShadow: "0px 2px 6px rgba(0,0,0,0.25)" } as ViewStyle, st]} />
    </RNPressable>
  );
}

/* ---------------- .segmented ---------------- */
export function Segmented<V extends string>({ value, onChange, options }: { value: V; onChange: (v: V) => void; options: [V, React.ReactNode][] }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex(([v]) => v === value));
  const n = options.length;
  const seg = w ? (w - 8 - 4 * (n - 1)) / n : 0;
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(-(idx * (seg + 4)), SPRING) }] }), [idx, seg]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: "row", backgroundColor: c.cream2, borderRadius: 16, padding: 4, gap: 4 }}>
      {seg > 0 && <Animated.View style={[{ position: "absolute", top: 4, bottom: 4, start: 4, width: seg, borderRadius: 12, backgroundColor: c.paper, boxShadow: c.shadowSm } as ViewStyle, st]} />}
      {options.map(([v, label]) => (
        <RNPressable key={v} onPress={() => onChange(v)} style={{ flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" }}>
          {typeof label === "string" ? <T w={600} color={v === value ? c.ink : c.ink2} align="center">{label}</T> : label}
        </RNPressable>
      ))}
    </View>
  );
}

/** الورقة ما تعبر مكانها، حتى ما تبين فتحة جوّاها */
const SHEET = { stiffness: 360, damping: 36, mass: 1, overshootClamping: true };

/* ---------------- .sheet: ورقة سفلية تنسحب لتحت حتى تنغلق ---------------- */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(open);
  const y = useSharedValue(800);
  const fade = useSharedValue(0);
  useEffect(() => {
    if (open) {
      setMounted(true);
      fade.value = withTiming(1, { duration: 200 });
      y.value = withSpring(0, SHEET);
    } else if (mounted) {
      fade.value = withTiming(0, { duration: 200 });
      y.value = withSpring(800, SHEET, (f) => { if (f) runOnJS(setMounted)(false); });
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const pan = Gesture.Pan()
    .onChange((e) => { y.value = Math.max(0, y.value + e.changeY * (y.value + e.changeY < 0 ? 0 : 1)); })
    .onEnd((e) => {
      if (y.value > 110 || e.velocityY > 600) runOnJS(onClose)();
      else y.value = withSpring(0, SHEET);
    });
  const sheetSt = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const scrimSt = useAnimatedStyle(() => ({ opacity: fade.value }));
  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[{ position: "absolute", inset: 0, backgroundColor: "rgba(8,24,29,0.55)" }, scrimSt]}>
        <RNPressable style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[{
        position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "88%", backgroundColor: c.paper,
        borderTopLeftRadius: 28, borderTopRightRadius: 28, boxShadow: "0px -20px 60px -20px rgba(0,0,0,0.35)",
      } as ViewStyle, sheetSt]}>
        <GestureDetector gesture={pan}>
          <View style={{ paddingTop: 10, paddingHorizontal: 18 }}>
            <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: c.line, alignSelf: "center", marginTop: 4, marginBottom: 14 }} />
            {title && <T display size={21} style={{ marginBottom: 12 }}>{title}</T>}
          </View>
        </GestureDetector>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24 + insets.bottom }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

/* ---------------- Spinner ---------------- */
export function Spinner({ size = 22, color }: { size?: number; color?: string }) {
  const { c } = useTheme();
  const col = color ?? c.ink;
  const r = useSharedValue(0);
  useEffect(() => { r.value = withTiming(360 * 1000, { duration: 900 * 1000 }); }, [r]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value % 360}deg` }] }));
  return (
    <Animated.View style={st}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={12} cy={12} r={9} fill="none" stroke={col} strokeOpacity={0.25} strokeWidth={3} />
        <Path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke={col} strokeWidth={3} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}
export { ActivityIndicator };

/* ---------------- الإشعارات العلوية (.toasts) ---------------- */
type Toast = { id: number; text: string; kind: "ok" | "error" | "info" };
const ToastCtx = createContext<(text: string, kind?: Toast["kind"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  const push = useCallback((text: string, kind: Toast["kind"] = "info") => {
    const id = Date.now() + Math.random();
    setList((l) => [...l.slice(-2), { id, text, kind }]);
    if (Platform.OS !== "web") Haptics.notificationAsync(kind === "error" ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success).catch(() => {});
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <View pointerEvents="box-none" style={{ position: "absolute", top: 10 + insets.top, left: 14, right: 14, alignItems: "center", gap: 8, zIndex: 80 }}>
        {list.map((t) => (
          <Animated.View key={t.id} entering={ZoomIn.springify().stiffness(420).damping(34)} exiting={FadeOut.duration(200)} layout={LinearTransition}
            style={{ maxWidth: 440, width: "100%", flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: t.kind === "error" ? "#6d1d14" : c.forest900, borderWidth: 1, borderColor: c.dockStroke, boxShadow: c.shadowLg } as ViewStyle}>
            <View style={{ width: 30, height: 30, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" }}>
              {t.kind === "error" ? <T w={700} color="#fff" align="center">!</T> : t.kind === "ok" ? <CheckIcon size={18} color="#fff" /> : <SparkleIcon size={18} color="#fff" />}
            </View>
            <T size={14} w={500} color="#fff" style={{ flex: 1 }}>{t.text}</T>
          </Animated.View>
        ))}
      </View>
    </ToastCtx.Provider>
  );
}

/* ---------------- الشاشة (.shell) مع الخلفية المتوهجة ---------------- */
/** موضع التمرير للشريط العلوي (حتى يظهر العنوان والخط بعد النزول مثل الموقع) */
const ScrollCtx = createContext<SharedValue<number> | null>(null);

/** غطاء خلف شريط الساعة والبطارية: يبين أول ما تنزل حتى المحتوى ما يمشي تحت الساعة (كان يتداخل وياها) */
export function StatusScrim({ y }: { y: SharedValue<number> }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const st = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, y.value / 16)) }));
  if (!insets.top) return null;
  return (
    <Animated.View pointerEvents="none" style={[{
      position: "absolute", top: 0, left: 0, right: 0, height: insets.top + 6, zIndex: 50,
      backgroundColor: alpha(c.cream, 0.94), backdropFilter: "blur(14px)", boxShadow: `0px 1px 0px ${c.lineSoft}`,
    } as ViewStyle, st]} />
  );
}

export function Screen({ children, scroll = true, bare, style, refresh, sticky }: { children: React.ReactNode; scroll?: boolean; bare?: boolean; style?: StyleProp<ViewStyle>; refresh?: React.ReactElement; sticky?: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; });
  const bg = (
    <View pointerEvents="none" style={{ position: "absolute", inset: 0, backgroundColor: c.cream, backgroundImage: `radial-gradient(900px 520px at 105% -8%, ${c.glow1}, transparent 60%), radial-gradient(760px 520px at -12% 108%, ${c.glow2}, transparent 60%)` } as ViewStyle} />
  );
  const pad = { paddingHorizontal: 18, paddingTop: sticky ? 0 : insets.top, paddingBottom: bare ? 40 + insets.bottom : 76 + 48 + insets.bottom };
  return (
    <ScrollCtx.Provider value={y}>
      <View style={{ flex: 1, paddingTop: sticky ? insets.top : 0 }}>
        {bg}
        {scroll ? (
          <Animated.ScrollView
            onScroll={onScroll} scrollEventThrottle={16} stickyHeaderIndices={sticky ? [0] : undefined}
            contentContainerStyle={[pad, style]} keyboardShouldPersistTaps="handled" refreshControl={refresh} showsVerticalScrollIndicator={false}
          >
            {children}
          </Animated.ScrollView>
        ) : (
          <View style={[{ flex: 1 }, pad, style]}>{children}</View>
        )}
        {scroll && !sticky && <StatusScrim y={y} />}
      </View>
    </ScrollCtx.Provider>
  );
}
export { SafeAreaView };

/* ---------------- الشريط العلوي للصفحات الداخلية (.appbar + PageBar) ---------------- */
/** العنوان يبين بعد ما تنزل شوية، والخط السفلي يبين ويا التمرير. استخدمها كأول عنصر بـ <Screen sticky> */
export function PageBar({ title, back, action, dark, alwaysTitle }: { title?: string; back?: string; action?: React.ReactNode; dark?: boolean; alwaysTitle?: boolean }) {
  const { c } = useTheme();
  const y = useContext(ScrollCtx);
  const titleSt = useAnimatedStyle(() => {
    if (alwaysTitle || !y) return { opacity: 1 };
    const t = Math.min(1, Math.max(0, (y.value - 40) / 70));
    return { opacity: t, transform: [{ translateY: 8 * (1 - t) }] };
  });
  const lineSt = useAnimatedStyle(() => ({ opacity: y ? Math.min(1, Math.max(0, y.value / 60)) : 0 }));
  return (
    <View style={{
      flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 14, paddingBottom: 10, marginHorizontal: -18, paddingHorizontal: 18, zIndex: 20,
    }}>
      {/* الخلفية تبين ويا التمرير بس، حتى ما يطلع مستطيل ورا زر الرجوع */}
      {!dark && <Animated.View pointerEvents="none" style={[{ position: "absolute", inset: 0, backgroundColor: alpha(c.cream, 0.94), borderBottomWidth: 1, borderColor: c.line } as ViewStyle, lineSt]} />}
      <IconBtn dark={dark} label="رجوع" onPress={() => (router.canGoBack() ? router.back() : back && router.replace(back as never))}>
        <ArrowIcon back size={22} color={dark ? "#fff" : undefined} />
      </IconBtn>
      <Animated.View style={[{ flex: 1 }, titleSt]}>{title ? <T display size={20} w={700} align="center" lh={1.6} color={dark ? "#fff" : undefined}>{title}</T> : null}</Animated.View>
      <View style={{ width: 44, alignItems: "flex-end" }}>{action}</View>
    </View>
  );
}

/* ---------------- دخول متتابع (Stagger/Item) ---------------- */
function itemIn(i: number) {
  return () => {
    "worklet";
    const d = 50 + i * 60;
    const sp = { stiffness: 380, damping: 30 };
    return {
      initialValues: { opacity: 0, transform: [{ translateY: 18 }, { scale: 0.98 }] },
      animations: {
        opacity: withDelay(d, withTiming(1, { duration: 220 })),
        transform: [{ translateY: withDelay(d, withSpring(0, sp)) }, { scale: withDelay(d, withSpring(1, sp)) }],
      },
    };
  };
}
export function Item({ children, i = 0, style }: { children: React.ReactNode; i?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={itemIn(i)} style={style}>
      {children}
    </Animated.View>
  );
}

/* ---------------- .tag و .pill ---------------- */
export function Tag({ children, kind }: { children: React.ReactNode; kind?: "flag" | "void" | "green" }) {
  const { c } = useTheme();
  const [bg, fg] = kind === "flag" ? [c.warnBg, c.warn] : kind === "void" ? [c.dangerBg, c.danger] : kind === "green" ? [c.forest100, c.brandText] : [c.cream2, c.ink2];
  return (
    <View style={{ borderRadius: 999, paddingVertical: 2, paddingHorizontal: 9, backgroundColor: bg }}>
      <T size={12} color={fg} lh={1.5}>{children}</T>
    </View>
  );
}

export function Skel({ h = 16, w = "100%", r = 16, style }: { h?: number; w?: number | `${number}%`; r?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const o = useSharedValue(0.6);
  useEffect(() => { const t = setInterval(() => { o.value = withTiming(o.value > 0.8 ? 0.6 : 1, { duration: 650 }); }, 650); return () => clearInterval(t); }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ height: h, width: w, borderRadius: r, backgroundColor: c.skelA }, st, style]} />;
}

/* ---------------- select.input: حقل يفتح ورقة اختيار ---------------- */
export function Select<V extends string>({ value, onChange, options, title, placeholder, sm }: { value: V | null; onChange: (v: V) => void; options: [V, string][]; title?: string; placeholder?: string; sm?: boolean }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const label = options.find(([v]) => v === value)?.[1];
  return (
    <>
      <Press onPress={() => setOpen(true)} scale={0.99} accessibilityRole="button" style={{
        minHeight: sm ? 44 : 54, borderRadius: sm ? 12 : 16, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.paper, paddingHorizontal: 16,
        flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8,
      }}>
        <T size={sm ? 15 : 17} color={label ? c.ink : c.ink3} numberOfLines={1} style={{ flex: 1 }}>{label ?? placeholder ?? "اختار"}</T>
      </Press>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        <View style={{ gap: 8 }}>
          {options.map(([v, l]) => {
            const on = v === value;
            return (
              <Press key={v} onPress={() => { onChange(v); setOpen(false); }} scale={0.98} style={{
                flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 16,
                backgroundColor: on ? c.brandTint : c.cream2,
              }}>
                <T w={on ? 700 : 500} style={{ flex: 1 }}>{l}</T>
                {on && <CheckIcon size={18} color={c.brandText} />}
              </Press>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}


/* ---------------- .two-tabs ---------------- */
export function TwoTabs<V extends string>({ value, onChange, options }: { value: V; onChange: (v: V) => void; options: [V, string][] }) {
  const { c, mode } = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: 4, padding: 4, borderRadius: 999, backgroundColor: c.cream2 }}>
      {options.map(([v, l]) => {
        const on = v === value;
        return (
          <RNPressable key={v} onPress={() => onChange(v)} style={{
            flex: 1, paddingVertical: 11, paddingHorizontal: 8, borderRadius: 999, alignItems: "center",
            backgroundColor: on ? (mode === "dark" ? c.cream : c.paper) : "transparent", boxShadow: on ? c.shadowSm : undefined,
          } as ViewStyle}>
            <T size={15} w={600} color={on ? c.ink : c.ink2} lh={1.5}>{l}</T>
          </RNPressable>
        );
      })}
    </View>
  );
}

/* ---------------- .sec-h عنوان قسم صغير ---------------- */
export function SecH({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 }}>
      <T size={13} w={700} tone="ink3" style={{ letterSpacing: 0.3 }}>{children}</T>
      {action}
    </View>
  );
}
