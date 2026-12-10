/** المساعدة للزبون: فيديوهات، وشكوى على محل أو للإدارة (نفس /help بالموقع) */
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { ComplaintForm, ComplaintList, TutorialList, type CRow } from "@/components/Support";
import { T } from "@/components/T";
import { Press, Screen, SecH, Skel } from "@/components/ui";
import { api } from "@/lib/api";
import { CATEGORY } from "@/lib/support";
import { useTheme } from "@/theme/theme";

type Data = { tuts: { id: string; title: string; youtube_id: string }[]; mine: (CRow & { target: string })[]; shops: { id: string; name: string }[] };

export default function Help() {
  const { c } = useTheme();
  const [d, setD] = useState<Data | null>(null);
  const load = useCallback(async () => {
    const r = await api<Data>("/api/app/help");
    if (r.ok) setD(r.data);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen style={{ gap: 18 }}>
      <View style={{ paddingTop: 18, paddingBottom: 12 }}>
        <Press onPress={() => (router.canGoBack() ? router.back() : router.navigate("/profile"))} scale={0.95} style={{ alignSelf: "flex-start" }}>
          <T size={13} w={600} color={c.brandText}>→ حسابي</T>
        </Press>
        <T display w={700} size={28} lh={1.25} style={{ marginTop: 4 }}>المساعدة</T>
      </View>
      {!d ? (
        <View style={{ gap: 10 }}><Skel h={300} r={24} /></View>
      ) : (
        <>
          {d.tuts.length > 0 && (
            <View style={{ gap: 10 }}>
              <SecH>شلون تستخدم التطبيق</SecH>
              <TutorialList items={d.tuts} />
            </View>
          )}
          <View style={{ gap: 10 }}>
            <SecH>عندك شكوى أو ملاحظة؟</SecH>
            <ComplaintForm
              endpoint="/api/complaints"
              merchants={d.shops.map((m) => [m.id, m.name])}
              categories={[["service", CATEGORY.service], ["stamp", CATEGORY.stamp], ["reward", CATEGORY.reward], ["app", CATEGORY.app], ["suggestion", CATEGORY.suggestion], ["other", CATEGORY.other]]}
              onSent={load}
            />
          </View>
          {d.mine.length > 0 && (
            <View style={{ gap: 10 }}>
              <SecH>شكاويك</SecH>
              <ComplaintList items={d.mine.map((x) => ({ ...x, merchant_name: x.target === "platform" ? "إدارة التطبيق" : x.merchant_name }))} labels={CATEGORY} empty="" show="merchant" />
            </View>
          )}
        </>
      )}
    </Screen>
  );
}
