/** تعلّم التطبيق + تواصل ويا إدارة التطبيق (نفس dashboard/help بالموقع، بدون تصنيف الدفع) */
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { DashScreen, dash } from "@/components/DashShell";
import { ComplaintForm, ComplaintList, TutorialList, type CRow } from "@/components/Support";
import { SecH, Skel } from "@/components/ui";
import { CATEGORY } from "@/lib/support";

type Data = { tuts: { id: string; title: string; youtube_id: string }[]; sent: CRow[] };

export default function Help() {
  const [d, setD] = useState<Data | null>(null);
  const load = useCallback(async () => {
    const r = await dash<Data>("help");
    if (r.ok) setD(r.data);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return (
    <DashScreen title="المساعدة" back={["/manager/more", "المزيد"]} style={{ gap: 18 }}>
      {!d ? (
        <Skel h={300} r={24} />
      ) : (
        <>
          <View style={{ gap: 10 }}>
            <SecH>تعلّم التطبيق</SecH>
            <TutorialList items={d.tuts} empty="الفيديوهات التعليمية راح تنزل قريباً." />
          </View>
          <View style={{ gap: 10 }}>
            <SecH>اكتب لإدارة التطبيق</SecH>
            {/* بالتطبيق ما نعرض تصنيف «الاشتراك والدفع» (شرط App Store) */}
            <ComplaintForm
              endpoint="/api/dashboard/complaints"
              categories={[["app", CATEGORY.app], ["suggestion", CATEGORY.suggestion], ["other", CATEGORY.other]]}
              placeholder="مشكلة، سؤال، أو اقتراح..."
              onSent={load}
            />
            {d.sent.length > 0 && (
              <>
                <SecH>رسائلك السابقة</SecH>
                <ComplaintList items={d.sent} labels={{ ...CATEGORY, billing: CATEGORY.other }} empty="" show="merchant" />
              </>
            )}
          </View>
        </>
      )}
    </DashScreen>
  );
}
