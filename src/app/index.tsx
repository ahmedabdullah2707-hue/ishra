import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { LAUNCH } from "@/components/aumi/Intro";
import { launchCover, onboarding, takeColdStart } from "@/lib/launch";
import { getToken, staffRole } from "@/lib/session";
import { useTheme } from "@/theme/theme";

/** البوابة: زبون مسجّل → الرئيسية، موظف → شاشته، غيرهم → الترحيب.
 *  أول فتحة للتطبيق: الافتتاحية الكاملة للجديد، والقصيرة للي مستعمله قبل. */
export default function Gate() {
  const { mode } = useTheme();
  const [to, setTo] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      const [customer, role, seen] = await Promise.all([getToken("customer"), staffRole(), onboarding.seen()]);
      const cold = takeColdStart();
      const home = customer ? "/(customer)" : role === "manager" ? "/manager" : role === "cashier" ? "/cashier" : null;
      if (cold && (home || seen)) launchCover.show();
      setTo(home ?? (cold && !seen ? "/welcome?intro=1" : "/welcome"));
    })();
  }, []);
  // نفس لون شاشة البداية، حتى ما يصير وميض بينها وبين الافتتاحية
  return to ? <Redirect href={to as never} /> : <View style={[{ flex: 1 }, LAUNCH[mode].bg]} />;
}
