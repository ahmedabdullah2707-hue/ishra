import { View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, Defs, Pattern, Rect } from "react-native-svg";
import { useTheme } from "@/theme/theme";

/** نقاط خفيفة (radial-gradient 1px) فوق الخلفيات الداكنة */
export function Dots({ gap = 16, opacity = 0.07 }: { gap?: number; opacity?: number }) {
  return (
    <Svg pointerEvents="none" style={{ position: "absolute", inset: 0, opacity }} width="100%" height="100%">
      <Defs>
        <Pattern id={`d${gap}`} width={gap} height={gap} patternUnits="userSpaceOnUse">
          <Circle cx={1} cy={1} r={1} fill="#fff" />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#d${gap})`} />
    </Svg>
  );
}

/** نقشة الافتتاحية: خانات أختام منقطة، متداخلة صفوفها. خفيفة حتى ما تزاحم الكلام */
export function Slots({ gap = 54, opacity = 0.16 }: { gap?: number; opacity?: number }) {
  const r = gap * 0.315;
  const row = gap * 0.92;
  const at: [number, number][] = [[gap / 2, row / 2], [0, row * 1.5], [gap, row * 1.5]];
  return (
    <Svg pointerEvents="none" style={{ position: "absolute", inset: 0, opacity }} width="100%" height="100%">
      <Defs>
        <Pattern id={`sl${gap}`} width={gap} height={row * 2} patternUnits="userSpaceOnUse">
          {at.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#dceef0" strokeWidth={1.3} strokeDasharray="3.500 4.500" />)}
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#sl${gap})`} />
    </Svg>
  );
}

/** .hero-green: رأس بترولي بزوايا سفلية دائرية، يمتد لحافة الشاشة */
export function HeroGreen({ children, style, top = 0 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; top?: number }) {
  const { c } = useTheme();
  return (
    <View style={[{
      marginHorizontal: -18, paddingHorizontal: 18, paddingTop: 20 + top, paddingBottom: 54,
      backgroundImage: c.hero, overflow: "hidden", borderBottomLeftRadius: 36, borderBottomRightRadius: 36,
    } as ViewStyle, style]}>
      <Slots />
      {children}
    </View>
  );
}
