import { useState } from "react";
import { View, type ViewStyle } from "react-native";
import { T } from "./T";
import { Press } from "./ui";
import { useTheme, type ThemePref } from "@/theme/theme";

/** اختيار المظهر: نهاري / ليلي / حسب الجهاز، مع معاينة صغيرة */
export function ThemePicker() {
  const { c, pref, setPref } = useTheme();
  const opts: [ThemePref, string, "light" | "dark" | "split"][] = [
    ["light", "نهاري", "light"],
    ["dark", "ليلي", "dark"],
    ["system", "حسب الجهاز", "split"],
  ];
  const [w, setW] = useState(0);
  const col = w ? (w - 10) / 2 : 0;
  return (
    <View accessibilityRole="radiogroup" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
      {opts.map(([m, label, look]) => {
        const on = pref === m;
        return (
          <Press key={m} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPref(m)} scale={0.95} style={{
            width: col || "48%", borderRadius: 20, padding: 10, backgroundColor: c.paper, gap: 8, alignItems: "center",
            boxShadow: `inset 0px 0px 0px ${on ? 2.5 : 2}px ${on ? c.forest700 : c.line}`,
          } as ViewStyle}>
            <Preview look={look} />
            <T size={14} w={600} color={on ? c.brandText : c.ink}>{label}</T>
          </Press>
        );
      })}
    </View>
  );
}

function Preview({ look }: { look: "light" | "dark" | "split" }) {
  const ink = useTheme().c.ink;
  const L = { bg: "#f4f2ee", card: "#fffefc", line: "#e6e0d6", hero: "#163a44" };
  const D = { bg: "#0f1f24", card: "#16292f", line: "#24404a", hero: "#22444d" };
  const box: ViewStyle = { width: "100%", aspectRatio: 1.25, maxHeight: 110, borderRadius: 14, overflow: "hidden", padding: 8, gap: 5 };
  if (look === "split") {
    return (
      <View style={[box, { backgroundImage: `linear-gradient(90deg, ${D.bg} 50%, ${L.bg} 50%)`, boxShadow: `inset 0px 0px 0px 1px ${L.line}`, alignItems: "center", justifyContent: "center" } as ViewStyle]}>
        <T size={22} lh={1.2} color={ink}>◐</T>
      </View>
    );
  }
  const p = look === "dark" ? D : L;
  return (
    <View style={[box, { backgroundColor: p.bg, boxShadow: `inset 0px 0px 0px 1px ${p.line}` } as ViewStyle]}>
      <View style={{ height: 26, borderRadius: 8, backgroundColor: p.hero }} />
      <View style={{ height: 8, borderRadius: 4, width: "80%", backgroundColor: p.card }} />
      <View style={{ height: 8, borderRadius: 4, width: "60%", backgroundColor: p.card }} />
      <View style={{ height: 8, borderRadius: 4, width: "35%", backgroundColor: "#f29a7c" }} />
    </View>
  );
}

