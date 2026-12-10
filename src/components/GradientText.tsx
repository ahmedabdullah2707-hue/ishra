import MaskedViewRaw from "@react-native-masked-view/masked-view";
import { Platform, View, type ViewStyle } from "react-native";
import { T } from "./T";

// typings المكتبة قديمة على React 19
const MaskedView = MaskedViewRaw as unknown as React.ComponentType<{ maskElement: React.ReactElement; children: React.ReactNode }>;

/** نص بتدرج لوني (background-clip: text بالموقع) */
export function GradientText({ children, gradient, ...t }: React.ComponentProps<typeof T> & { gradient: string }) {
  if (Platform.OS === "web") {
    return <T {...t} style={[t.style, { backgroundImage: gradient, backgroundClip: "text", WebkitBackgroundClip: "text", color: "transparent" } as object]}>{children}</T>;
  }
  return (
    <MaskedView maskElement={<T {...t}>{children}</T>}>
      <View style={{ backgroundImage: gradient } as ViewStyle}>
        <T {...t} style={[t.style, { opacity: 0 }]}>{children}</T>
      </View>
    </MaskedView>
  );
}
