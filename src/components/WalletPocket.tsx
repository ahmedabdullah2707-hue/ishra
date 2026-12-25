/**
 * جيب المحفظة: يغطي البطاقات من جوّا ويخلي رؤوسها طالعة، بنفس شكل محفظة الشعار (لسان وطبّاگة مرجانية).
 * الضغط عليه يفتح المحفظة: الجيب ينزل ويختفي والبطاقات تنفرش.
 */
import { useEffect, useState } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { ARRIVE, DUR, EASE } from "@/theme/motion";
import { useTheme } from "@/theme/theme";
import { T } from "./T";
import { Press } from "./ui";

/** المحفظة أعرض من البطاقات شوية حتى تبين محتويتها */
const OUT = 7;
/** نزلة حافة الجيب من النص */
const DIP = 9;
const R = 26;
const TAB_W = 96, TAB_H = 54;

/** لون الجلد: بترولي دائماً (لون محفظة الشعار)، وبالليل أفتح درجة حتى ينفصل عن الصفحة */
const SKIN = {
  light: { top: "#22596a", bottom: "#163a44", back: "#0f2f39", tab: "#1b4a57", line: "rgba(246,242,234,0.34)" },
  dark: { top: "#2f6b79", bottom: "#1f4c58", back: "#183c46", tab: "#2a616e", line: "rgba(246,242,234,0.32)" },
};

const edge = (w: number, y: number, x: number) => `C${x + (w - 2 * x) * 0.3} ${y} ${w * 0.34} ${y + DIP} ${w / 2} ${y + DIP}S${x + (w - 2 * x) * 0.7} ${y} ${w - x}`;

export function WalletPocket({ on, top, height, onOpen }: { on: boolean; top: number; height: number; onOpen: () => void }) {
  const { mode } = useTheme();
  const s = SKIN[mode];
  const [w, setW] = useState(0);
  const o = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    // يفتح: الجيب ينزل أول. يسد: البطاقات تنضم وبعدها يطلع عليها
    o.value = on ? withDelay(170, withTiming(1, ARRIVE)) : withTiming(0, { duration: DUR.quick, easing: EASE.exit });
  }, [on, o]);
  const front = useAnimatedStyle(() => ({ opacity: Math.min(1, o.value * 1.6), transform: [{ translateY: 70 * (1 - o.value) }] }));
  const back = useAnimatedStyle(() => ({ opacity: o.value }));
  const h = height, ty = (h - TAB_H) / 2 + 6;
  const body = `M0 ${R * 0.55}Q0 0 ${R * 0.55} 0${edge(w, 0, R * 0.55)} 0Q${w} 0 ${w} ${R * 0.55}V${h - R}Q${w} ${h} ${w - R} ${h}H${R}Q0 ${h} 0 ${h - R}Z`;
  const stitch = `M9 ${h - R}V${22}Q9 10 20 10${edge(w, 10, 20)} 10Q${w - 9} 10 ${w - 9} 22V${h - R}Q${w - 9} ${h - 9} ${w - R} ${h - 9}H${R}Q9 ${h - 9} 9 ${h - R}Z`;
  const tab = `M${w} ${ty}H${w - TAB_W + 27}A27 27 0 0 0 ${w - TAB_W + 27} ${ty + TAB_H}H${w}`;
  return (
    <>
      {/* ظهر المحفظة: يبين من الجوانب ورا البطاقات */}
      <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 34, left: -OUT, right: -OUT, height: top - 34 + h / 2, borderRadius: 20, backgroundColor: s.back, zIndex: -1 }, back]} />
      <Animated.View pointerEvents={on ? "auto" : "none"} accessibilityElementsHidden={!on} style={[{ position: "absolute", top, left: -OUT, right: -OUT, height: h, zIndex: 50 }, front]}>
        <Press onPress={onOpen} scale={0.985} accessibilityLabel="افتح المحفظة" style={{ height: h }}>
          <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={{ height: h, justifyContent: "center", direction: "ltr" } as ViewStyle}>
            {w > 0 && (
              <Svg width={w} height={h} style={{ position: "absolute", top: 0, left: 0, overflow: "visible", filter: "drop-shadow(0px -6px 12px rgba(0,0,0,0.34)) drop-shadow(0px 16px 20px rgba(0,0,0,0.26))" } as object}>
                <Defs>
                  <LinearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={s.top} /><Stop offset="1" stopColor={s.bottom} /></LinearGradient>
                </Defs>
                <Path d={body} fill="url(#skin)" />
                <Path d={stitch} fill="none" stroke={s.line} strokeWidth={1.4} strokeDasharray="7 6" strokeLinecap="round" />
                <Path d={`${tab}Z`} fill={s.tab} />
                <Path d={tab} fill="none" stroke="rgba(246,242,234,0.5)" strokeWidth={2} />
                <Circle cx={w - TAB_W + 30} cy={ty + TAB_H / 2} r={12} fill="#f29a7c" />
                <Circle cx={w - TAB_W + 30} cy={ty + TAB_H / 2} r={6.5} fill="none" stroke="rgba(120,48,28,0.35)" strokeWidth={1.5} />
              </Svg>
            )}
            <T size={15} w={700} color="#f6f2ea" align="center" style={{ marginTop: 12, marginRight: TAB_W - 20 }}>افتح المحفظة</T>
          </View>
        </Press>
      </Animated.View>
    </>
  );
}
