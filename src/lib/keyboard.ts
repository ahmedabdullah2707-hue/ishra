import { useEffect } from "react";
import { Keyboard, Platform } from "react-native";
import { useSharedValue, withTiming } from "react-native-reanimated";
import { EASE } from "@/theme/motion";

/** طول الكيبورد وهو مفتوح. المتصفح يرفع الصفحة لحاله، وبالموبايل نرفعها إحنا حتى الحقل والزر ما ينغطون */
export function useKeyboardHeight() {
  const h = useSharedValue(0);
  useEffect(() => {
    if (Platform.OS === "web") return;
    const ios = Platform.OS === "ios";
    const move = (to: number, duration?: number) => { h.value = withTiming(to, { duration: duration || 220, easing: EASE.sheet }); };
    const a = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", (e) => move(e.endCoordinates.height, e.duration));
    const b = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", (e) => move(0, e?.duration));
    return () => { a.remove(); b.remove(); };
  }, [h]);
  return h;
}
