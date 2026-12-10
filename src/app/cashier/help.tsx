/** تعلّم التطبيق (فيديوهات للكاشير والمدير) — نفس /staff/help بالموقع */
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { TutorialList } from "@/components/Support";
import { T } from "@/components/T";
import { Press, Screen, Skel } from "@/components/ui";
import { api } from "@/lib/api";
import { staffOut } from "@/lib/session";
import { useTheme } from "@/theme/theme";

export default function StaffHelp() {
  const { c } = useTheme();
  const [tuts, setTuts] = useState<{ id: string; title: string; youtube_id: string }[] | null>(null);
  useEffect(() => {
    api<{ tuts: { id: string; title: string; youtube_id: string }[] }>("/api/app/staff-help").then((r) => {
      if (r.ok) setTuts(r.data.tuts);
      else if (r.status === 401 || r.status === 402) staffOut(r.status === 402);
    });
  }, []);
  return (
    <Screen style={{ gap: 16 }}>
      <View style={{ paddingTop: 0 }}>
        <Press onPress={() => (router.canGoBack() ? router.back() : router.replace("/cashier"))} scale={0.95} style={{ alignSelf: "flex-start" }}>
          <T size={13} w={600} color={c.brandText}>→ شاشة الختم</T>
        </Press>
        <T display w={700} size={28} lh={1.25} style={{ marginTop: 4 }}>تعلّم التطبيق</T>
      </View>
      {tuts ? <TutorialList items={tuts} empty="الفيديوهات التعليمية راح تنزل قريباً." /> : <Skel h={200} r={20} />}
    </Screen>
  );
}
