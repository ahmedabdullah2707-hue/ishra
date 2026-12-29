import { Platform, Text, type TextProps, type TextStyle } from "react-native";
import { useTheme } from "@/theme/theme";
import { font, weight } from "@/theme/tokens";

type Props = TextProps & {
  size?: number;
  w?: 400 | 500 | 600 | 700 | 800;
  /** خط العناوين (Alexandria) مثل h1/h2/.display بالموقع */
  display?: boolean;
  color?: string;
  tone?: "ink" | "ink2" | "ink3" | "brand" | "coral" | "danger" | "ok";
  align?: TextStyle["textAlign"];
  lh?: number;
};

/** تكبير الخط من إعدادات الجهاز: نسمح بيه لحد حدّ ما تنكسر الأزرار والبطاقات (المتصفح ما يكبّر أصلاً) */
const MAX_SCALE = 1.15;

/**
 * أقل ارتفاع سطر بالموبايل: iOS يقص رأس الحروف إذا السطر أقصر من ارتفاع الخط.
 * Alexandria: فوق 0.968 + تحت 0.251 ← 1.22. IBM Plex: نازل 0.415 + 0.74 ← 1.2.
 */
const MIN_LH = Platform.OS === "web" ? { display: 0, body: 0 } : { display: 1.25, body: 1.2 };

/** نص بنفس قواعد الموقع: 16px وارتفاع سطر 1.6 والخط IBM Plex Sans Arabic */
export function T({ size = 16, w = 400, display, color, tone = "ink", align, lh, style, ...rest }: Props) {
  const { c } = useTheme();
  // Alexandria أعرض وأكبر من الخط القديم، فنفس المقاس يطلع أكبر بالعين
  const px = display ? Math.round(size * 0.88 * 2) / 2 : size;
  const col = color ?? { ink: c.ink, ink2: c.ink2, ink3: c.ink3, brand: c.brandText, coral: c.coral2, danger: c.danger, ok: c.ok }[tone];
  return (
    <Text
      maxFontSizeMultiplier={MAX_SCALE}
      {...rest}
      style={[
        {
          includeFontPadding: false, // أندرويد يزيد فراغ فوق وتحت الخط
          fontFamily: display ? (w >= 700 ? font.display : font.displaySemi) : weight(w),
          fontSize: px,
          lineHeight: Math.round(size * Math.max(lh ?? (display ? 1.3 : 1.6), display ? MIN_LH.display : MIN_LH.body)),
          color: col,
          textAlign: align ?? "right",
          writingDirection: "rtl",
        },
        style,
      ]}
    />
  );
}
