import { useEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { launchCover } from "@/lib/launch";
import { useTheme } from "@/theme/theme";
import { LAUNCH, PLATE_R } from "./Intro";
import { AnimatedMark, BOX, BUILD } from "./Mark";
import { BTN } from "./paths";
import { E, seg } from "./timeline";

const T0 = 0;
const SPEED = 1.6;
const S = 0.21;

/** الافتتاحية القصيرة (ثانية ونص): النقطة تصير طبّاگة، ينبني الشعار، وينفتح التطبيق.
 *  الشاشة اللي وراها تحمّل بياناتها بنفس الوقت، فما نأخر أحد. */
export function LaunchCover() {
  const [on, setOn] = useState(false);
  useEffect(() => launchCover.subscribe(setOn), []);
  return on ? <Cover onDone={() => setOn(false)} /> : null;
}

function Cover({ onDone }: { onDone: () => void }) {
  const { width: w, height: h } = useWindowDimensions();
  const reduced = useReducedMotion();
  const look = LAUNCH[useTheme().mode];
  const end = T0 + BUILD.end;
  const t = useSharedValue(reduced ? end : 0);
  const out = useSharedValue(0);
  useEffect(() => {
    t.set(withTiming(end, { duration: (end / SPEED) * 1000, easing: Easing.linear }));
    out.set(withDelay((end / SPEED) * 1000 + 60, withTiming(1, { duration: 280, easing: Easing.bezier(0.23, 1, 0.32, 1) }, (ok) => { if (ok) scheduleOnRN(onDone); })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const g = Math.min(w / 390, h / 700);
  const k = S * g;
  const bg = useAnimatedStyle(() => ({ opacity: 1 - out.get() }));
  // الطبّاگة تبدي بنص الشاشة، وبعدين الشعار ياخذ مكانه بالنص
  const st = useAnimatedStyle(() => {
    const p = seg(t.get(), T0 + 0.12, 0.7, E.inOut);
    const x0 = w / 2 - (BTN.x - BOX.x) * k;
    const y0 = h / 2 - (BTN.y - BOX.y) * k;
    const x1 = w / 2 - (632 - BOX.x) * k;
    const y1 = h / 2 - (740 - BOX.y) * k;
    return { transform: [{ translateX: x0 + (x1 - x0) * p }, { translateY: y0 + (y1 - y0) * p }, { scale: 1 + 0.08 * out.get() }] };
  });
  const R = PLATE_R * g;
  const plate = useAnimatedStyle(() => {
    const p = seg(t.get(), T0 + 0.02, 0.45, E.out);
    const m = seg(t.get(), T0 + 0.12, 0.7, E.inOut);
    return { opacity: p > 0 ? 1 : 0, transform: [{ translateX: -(BTN.x - 632) * k * (1 - m) }, { translateY: ((622 - 740) * m - (BTN.y - 622) * (1 - m)) * k }, { scale: Math.max(0.05, p) * (1 + 0.08 * out.get()) }] };
  });
  return (
    <Animated.View accessibilityLabel="AUMI Card" style={[StyleSheet.absoluteFill, look.bg, { zIndex: 100 }, bg]}>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, direction: "ltr" }}>
        {look.plate && <Animated.View style={[{ position: "absolute", left: w / 2 - R, top: h / 2 - R, width: 2 * R, height: 2 * R, borderRadius: R, backgroundColor: look.plate }, plate]} />}
        <Animated.View style={[{ position: "absolute", left: 0, top: 0 }, st]}>
          <AnimatedMark k={k} t={t} t0={T0} press={99} wordColor={look.word} wordDy={look.wordDy} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}
