import { Text, type TextProps, type TextStyle } from "react-native";
import { useTheme } from "@/theme/theme";
import { font, weight } from "@/theme/tokens";

type Props = TextProps & {
  size?: number;
  w?: 400 | 500 | 600 | 700 | 800;
  /** خط العناوين (Noto Naskh) مثل h1/h2/.display بالموقع */
  display?: boolean;
  color?: string;
  tone?: "ink" | "ink2" | "ink3" | "brand" | "coral" | "danger" | "ok";
  align?: TextStyle["textAlign"];
  lh?: number;
};

/** نص بنفس قواعد الموقع: 16px وارتفاع سطر 1.6 والخط IBM Plex Sans Arabic */
export function T({ size = 16, w = 400, display, color, tone = "ink", align, lh, style, ...rest }: Props) {
  const { c } = useTheme();
  const col = color ?? { ink: c.ink, ink2: c.ink2, ink3: c.ink3, brand: c.brandText, coral: c.coral2, danger: c.danger, ok: c.ok }[tone];
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: display ? (w >= 700 ? font.display : font.displaySemi) : weight(w),
          fontSize: size,
          lineHeight: Math.round(size * (lh ?? (display ? 1.3 : 1.6))),
          color: col,
          textAlign: align ?? "right",
          writingDirection: "rtl",
        },
        style,
      ]}
    />
  );
}
