import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { LAUNCH } from "@/components/aumi/Intro";
import { launchCover, onboarding, takeColdStart } from "@/lib/launch";
import { getToken, saveCustomer, staffRole } from "@/lib/session";
import { api } from "@/lib/api";
import { STORES } from "@/lib/platform";
import { useTheme } from "@/theme/theme";

const CHECKED = "aumi_cookie_checked";

/** البوابة: زبون مسجّل → الرئيسية، موظف → شاشته، غيرهم → الترحيب.
 *  أول فتحة للتطبيق: الافتتاحية الكاملة للجديد، والقصيرة للي مستعمله قبل. */
export default function Gate() {
  const { mode } = useTheme();
  const [to, setTo] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      let [customer, role, seen] = await Promise.all([getToken("customer"), STORES ? staffRole() : null, onboarding.seen()]);
      // زبون الموقع القديم: عنده كوكي شغّال بس ماكو علامة. نسأل السيرفر مرة وحدة حتى ما يسجل من جديد
      if (Platform.OS === "web" && !customer && !role && !localStorage.getItem(CHECKED)) {
        const r = await api("/api/app/home");
        if (r.ok) { await saveCustomer(); customer = "web"; }
        if (r.ok || r.status === 401) localStorage.setItem(CHECKED, "1");
      }
      const cold = takeColdStart();
      const home = customer ? "/(customer)" : role === "manager" ? "/manager" : role === "cashier" ? "/cashier" : null;
      if (cold && (home || seen)) launchCover.show();
      setTo(home ?? (cold && !seen ? "/welcome?intro=1" : "/welcome"));
    })();
  }, []);
  // نفس لون شاشة البداية، حتى ما يصير وميض بينها وبين الافتتاحية
  return to ? <Redirect href={to as never} /> : <View style={[{ flex: 1 }, LAUNCH[mode].bg]} />;
}
