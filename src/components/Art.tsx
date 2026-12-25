/** رسمات بألوان التطبيق بدل الإيموجي: نفس الهدية اللي بالافتتاحية وبالشعار */
import { View, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { useTheme } from "@/theme/theme";
import { SCENE } from "./aumi/paths";

export const BOW = "M0 -22C-12 -66 -70 -64 -60 -36C-54 -20 -22 -20 0 -22ZM0 -22C12 -66 70 -64 60 -36C54 -20 22 -20 0 -22Z";
export const BOX_BODY = "M-72 8H72V74A16 16 0 0 1 56 90H-56A16 16 0 0 1 -72 74Z";

export function GiftArt({ size = 64, ribbon = "#163a44" }: { size?: number; ribbon?: string }) {
  return (
    <Svg width={size} height={size} viewBox="-86 -76 172 172">
      <Path d={BOX_BODY} fill="#e6b04a" />
      <Path d="M-72 8H72V22H-72Z" fill="#c9952e" fillOpacity={0.55} />
      <Rect x={-11} y={8} width={22} height={82} fill={ribbon} />
      <Rect x={-82} y={-20} width={164} height={32} rx={10} fill="#efc26a" />
      <Rect x={-11} y={-20} width={22} height={32} fill={ribbon} />
      <Path d={BOW} fill="none" stroke={ribbon} strokeWidth={11} strokeLinejoin="round" />
    </Svg>
  );
}

export function CrownArt({ size = 26 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3.500 7.500l4.700 4L12 4.500l3.800 7 4.700-4-1.700 10.500H5.200Z" fill="#e6b04a" stroke="#163a44" strokeWidth={1.300} strokeLinejoin="round" />
      <Path d="M6 20.200h12" stroke="#163a44" strokeWidth={1.800} strokeLinecap="round" />
    </Svg>
  );
}

/** سماء الافتتاحية ومحلاتها ورا رأس الصفحة، تذوب بخلفية الصفحة. تنحط أول شي داخل المحتوى */
export function SkyHeader({ height = 250, top = 0 }: { height?: number; top?: number }) {
  const { c } = useTheme();
  const box: ViewStyle = { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 };
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: -top, start: -18, end: -18, height: height + top, overflow: "hidden" }}>
      <View style={[box, { backgroundImage: `linear-gradient(180deg, ${c.sky1} 0%, ${c.sky2} 55%, ${c.cream} 100%)` } as ViewStyle]} />
      <Svg style={box} width="100%" height="100%" viewBox="0 214 390 206" preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id="sky-out" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.cream} stopOpacity={0} />
            <Stop offset="1" stopColor={c.cream} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Path d={SCENE.far} fill={c.skyFar} />
        <Path d={SCENE.awnings} fill={c.skyNear} />
        <Path d={SCENE.doors} fill={c.skyNear} fillOpacity={0.7} />
        <Rect x={-400} y={262} width={1200} height={159} fill="url(#sky-out)" />
      </Svg>
    </View>
  );
}
