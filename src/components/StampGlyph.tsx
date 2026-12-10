import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { StampIcon, StarIcon } from "./Icons";
import { Logo } from "./Logo";

/** شكل الختم المطبوع على البطاقة (نفس الموقع) */
export function StampGlyph({ kind, size = 18, color, logoText, name }: { kind: string; size?: number; color: string; logoText?: string | null; name?: string }) {
  switch (kind) {
    case "coffee":
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" fill={color} fillOpacity={0.18} />
          <Path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16" />
          <Path d="M8.5 3.5c-.6.8.6 1.4 0 2.3M12 3.5c-.6.8.6 1.4 0 2.3" />
        </Svg>
      );
    case "heart":
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill={color}>
          <Path d="M12 20.3s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.6c0 5.5-7.5 10.1-7.5 10.1z" />
        </Svg>
      );
    case "check":
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5 12.5l4.5 4.5L19 7.5" />
        </Svg>
      );
    case "dot":
      return <View style={{ width: size * 0.62, height: size * 0.62, borderRadius: 999, backgroundColor: color }} />;
    case "star":
      return <StarIcon size={size} color={color} />;
    case "logo":
      return (
        <View style={{ width: size + 8, height: size + 8, borderRadius: 999, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
          <Logo text={logoText} name={name ?? ""} size={size * 0.7} color={color} round />
        </View>
      );
    default:
      return <StampIcon size={size} color={color} />;
  }
}
