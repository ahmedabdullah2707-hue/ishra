/**
 * طبقة فوق كل الشاشات، بدل Modal بالموبايل. Modal بأندرويد نافذة ثانية: ما يغطي منطقة أزرار النظام، والسحب ما يوصل لها،
 * والكيبورد ما يخبرنا بطوله. هنا الورقة تنرسم بنفس نافذة التطبيق، فتطلع وتتحرك نفس الشي بالجهازين.
 */
import { useEffect, useId, useLayoutEffect, useSyncExternalStore } from "react";
import { BackHandler, StyleSheet, View } from "react-native";

let layers: { id: string; node: React.ReactNode }[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const put = (id: string, node: React.ReactNode) => {
  layers = layers.some((l) => l.id === id) ? layers.map((l) => (l.id === id ? { id, node } : l)) : [...layers, { id, node }];
  emit();
};
const drop = (id: string) => { layers = layers.filter((l) => l.id !== id); emit(); };

/** محتواه يطلع بالطبقة العليا. onBack: زر الرجوع بأندرويد */
export function Overlay({ children, onBack }: { children: React.ReactNode; onBack: () => void }) {
  const id = useId();
  useLayoutEffect(() => { put(id, children); });
  useLayoutEffect(() => () => drop(id), [id]);
  useEffect(() => {
    const s = BackHandler.addEventListener("hardwareBackPress", () => { onBack(); return true; });
    return () => s.remove();
  }, [onBack]);
  return null;
}

/** مكان الطبقات: مرة وحدة بـ app/_layout */
export function OverlayHost() {
  const list = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => layers, () => layers);
  return list.map((l) => <View key={l.id} accessibilityViewIsModal style={[StyleSheet.absoluteFill, { zIndex: 70, overflow: "hidden" }]}>{l.node}</View>);
}
