/** شكاوي وملاحظات زبائن المحل (نفس dashboard/complaints بالموقع) */
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { DashScreen, dash } from "@/components/DashShell";
import { ComplaintList, type CRow } from "@/components/Support";
import { T } from "@/components/T";
import { Skel } from "@/components/ui";
import { CATEGORY } from "@/lib/support";

export default function Complaints() {
  const [items, setItems] = useState<CRow[] | null>(null);
  const load = useCallback(async () => {
    const r = await dash<{ items: CRow[] }>("complaints");
    if (r.ok) setItems(r.data.items);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const open = (items ?? []).filter((x) => x.status === "open").length;
  return (
    <DashScreen title="شكاوي الزبائن" back={["/manager/more", "المزيد"]} refresh={load} style={{ gap: 14 }}>
      {!items ? (
        <View style={{ gap: 8 }}><Skel h={120} r={20} /><Skel h={120} r={20} /></View>
      ) : (
        <>
          <T tone="ink2">{open > 0 ? `عندك ${open} ${open === 1 ? "شكوى مفتوحة" : "شكاوي مفتوحة"}. رد عليها وعلّمها انحلّت حتى الزبون يعرف إنك تابعت.` : "ماكو شكاوي مفتوحة 👌"}</T>
          <ComplaintList items={items} labels={CATEGORY} resolveEndpoint="/api/dashboard/complaints" empty="ما وصلتك أي شكوى من زبائنك." onChange={load} />
        </>
      )}
    </DashScreen>
  );
}
